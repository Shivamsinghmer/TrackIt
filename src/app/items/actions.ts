"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";
import { embedText, embedImage, toVectorLiteral } from "@/lib/jina";
import { generateClaimQuestions } from "@/lib/groq";
import type { Item, ItemType } from "@/lib/types";

export type ActionState = { error: string } | undefined;

// These run against the NORMALISED 0-1 score that match_items returns, not a
// raw cosine (see the comment on the SQL function — the text and image scales
// are wildly different and are rescaled there before being compared).
// Auto-matching is stricter than search: a stored match implies confidence,
// whereas search can afford to show weaker candidates the user can judge.
const AUTO_MATCH_THRESHOLD = 0.5;
const SEARCH_THRESHOLD = 0.35;

export async function createItemAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const type = formData.get("type");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() || null;
  const color = String(formData.get("color") ?? "").trim() || null;
  const location = String(formData.get("location") ?? "").trim() || null;
  const itemDate = String(formData.get("item_date") ?? "").trim();
  const image = formData.get("image");

  if (type !== "lost" && type !== "found") {
    return { error: "Invalid report type." };
  }
  if (!title || !description) {
    return { error: "Title and description are required." };
  }

  let imageUrl: string | null = null;
  let imageEmbedding: number[] | null = null;

  if (image instanceof File && image.size > 0) {
    const ext = image.name.split(".").pop() || "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("item-images")
      .upload(path, image, { contentType: image.type });

    // Photo is optional — if the upload fails (missing bucket, network
    // hiccup, etc.) the report still saves on title/description alone
    // rather than blocking the whole submission.
    if (uploadError) {
      console.error("Image upload failed", uploadError);
    } else {
      const {
        data: { publicUrl },
      } = supabase.storage.from("item-images").getPublicUrl(path);
      imageUrl = publicUrl;

      try {
        imageEmbedding = await embedImage(publicUrl);
      } catch (err) {
        console.error("Image embedding failed", err);
      }
    }
  }

  let textEmbedding: number[] | null = null;
  try {
    textEmbedding = await embedText(`${title}. ${description}`);
  } catch (err) {
    console.error("Text embedding failed", err);
  }

  const { data: inserted, error: insertError } = await supabase
    .from("items")
    .insert({
      reporter_id: user.id,
      type,
      title,
      description,
      category,
      color,
      location,
      item_date: itemDate || undefined,
      image_url: imageUrl,
      image_embedding: imageEmbedding ? toVectorLiteral(imageEmbedding) : null,
      text_embedding: textEmbedding ? toVectorLiteral(textEmbedding) : null,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    return { error: insertError?.message ?? "Could not save report." };
  }

  await findAndStoreMatches(inserted.id, type, imageEmbedding ?? textEmbedding);

  revalidatePath("/items");
  redirect(`/items/${inserted.id}`);
}

async function findAndStoreMatches(
  itemId: string,
  type: ItemType,
  queryEmbedding: number[] | null
) {
  if (!queryEmbedding) return;

  const supabase = await createClient();
  const oppositeType: ItemType = type === "lost" ? "found" : "lost";

  const { data: candidates, error: rpcError } = await supabase.rpc("match_items", {
    query_embedding: toVectorLiteral(queryEmbedding),
    match_type: oppositeType,
    match_threshold: AUTO_MATCH_THRESHOLD,
    match_count: 5,
  });

  if (rpcError) {
    console.error("Match lookup failed", rpcError);
    return;
  }
  if (!candidates?.length) return;

  const rows = (candidates as { id: string; similarity: number }[]).map((c) => ({
    lost_item_id: type === "lost" ? itemId : c.id,
    found_item_id: type === "found" ? itemId : c.id,
    similarity_score: c.similarity,
  }));

  const { error: matchError } = await supabase
    .from("matches")
    .upsert(rows, { onConflict: "lost_item_id,found_item_id", ignoreDuplicates: true });

  if (matchError) {
    // Non-fatal: the report itself is already saved.
    console.error("Storing matches failed", matchError);
  }
}

export type SearchResult = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  image_url: string | null;
  similarity: number;
};

export async function searchItemsAction(
  query: string,
  searchType: ItemType
): Promise<SearchResult[]> {
  if (!query.trim()) return [];

  const supabase = await createClient();

  // A Server Action is a public POST endpoint — rendering the search UI behind
  // auth is not a security boundary. Without this check anyone could enumerate
  // every report and burn the embedding quota.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const queryEmbedding = await embedText(query);

  const { data, error } = await supabase.rpc("match_items", {
    query_embedding: toVectorLiteral(queryEmbedding),
    match_type: searchType,
    match_threshold: SEARCH_THRESHOLD,
    match_count: 20,
  });

  if (error) {
    console.error("Search failed", error);
    return [];
  }

  return (data as SearchResult[]) ?? [];
}

export async function getClaimQuestionsAction(
  itemId: string
): Promise<{ questions: string[] } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: item } = await supabase
    .from("items")
    .select("title, description, category, color, reporter_id")
    .eq("id", itemId)
    .single<
      Pick<Item, "title" | "description" | "category" | "color" | "reporter_id">
    >();

  if (!item) return { error: "Item not found." };

  // These questions are the anti-false-claim check. Showing them to anyone
  // would hand a would-be false claimant the exact script they'll be asked.
  if (item.reporter_id !== user.id) {
    return { error: "Only the person who filed this report can generate verification questions." };
  }

  try {
    const questions = await generateClaimQuestions(item);
    return { questions };
  } catch (err) {
    console.error("Claim question generation failed", err);
    return { error: "Couldn't generate questions right now." };
  }
}

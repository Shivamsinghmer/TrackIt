"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";
import { embedText, embedImage, toVectorLiteral } from "@/lib/jina";
import { generateClaimQuestions } from "@/lib/groq";
import { getUserEmail } from "@/lib/supabase-admin";
import { appUrl, sendMatchEmail } from "@/lib/notify";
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

  // Always query with the TEXT embedding — never the image one. See the note
  // on findAndStoreMatches.
  await findAndStoreMatches(inserted.id, type, title, location, textEmbedding);

  revalidatePath("/items");
  redirect(`/items/${inserted.id}`);
}

/**
 * The query embedding must always be the item's TEXT embedding.
 *
 * match_items normalises a candidate's text column with text-query anchors and
 * its image column with cross-modal anchors — both of which only hold when the
 * *query* is text. Passing an image embedding (as this did when a photo was
 * present) pushed every real pair through the wrong scale: a textbook match
 * scoring 0.318 normalised to 0.000, so nothing ever matched.
 *
 * Measured separation for this model:
 *   text  vs text    unrelated 0.46  related 0.84   <- strong
 *   text  vs image   unrelated 0.09  related 0.32   <- strong
 *   image vs image   unrelated 0.668 related 0.665  <- no signal at all
 *
 * That last row is why image-to-image comparison is deliberately unused: two
 * photos of different objects score the same as two photos of similar ones.
 * Don't "improve" this by feeding the image embedding back in.
 */
async function findAndStoreMatches(
  itemId: string,
  type: ItemType,
  title: string,
  location: string | null,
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

  // ignoreDuplicates makes this ON CONFLICT DO NOTHING, so select() returns
  // only the rows that were genuinely new — exactly the set worth emailing on.
  const { data: newMatches, error: matchError } = await supabase
    .from("matches")
    .upsert(rows, { onConflict: "lost_item_id,found_item_id", ignoreDuplicates: true })
    .select("id, lost_item_id, found_item_id, similarity_score, notified_at");

  if (matchError) {
    // Non-fatal: the report itself is already saved.
    console.error("Storing matches failed", matchError);
    return;
  }

  // Only a newly filed FOUND report can surprise someone: whoever reports a
  // lost item sees its matches on screen immediately after submitting.
  if (type !== "found" || !newMatches?.length) return;

  // Runs after the response is sent, so the reporter isn't kept waiting on
  // email delivery.
  after(async () => {
    await notifyLostReporters(
      newMatches as MatchRow[],
      { title, location }
    );
  });
}

type MatchRow = {
  id: string;
  lost_item_id: string;
  found_item_id: string;
  similarity_score: number;
  notified_at: string | null;
};

async function notifyLostReporters(
  matches: MatchRow[],
  found: { title: string; location: string | null }
) {
  const pending = matches.filter((m) => !m.notified_at);
  if (!pending.length) return;

  const supabase = await createClient();
  const { data: lostItems } = await supabase
    .from("items")
    .select("id, title, reporter_id")
    .in("id", pending.map((m) => m.lost_item_id))
    .returns<Pick<Item, "id" | "title" | "reporter_id">[]>();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  for (const match of pending) {
    const lost = lostItems?.find((i) => i.id === match.lost_item_id);
    if (!lost) continue;
    // Don't email someone about their own find.
    if (lost.reporter_id === user?.id) continue;

    const to = await getUserEmail(lost.reporter_id);
    if (!to) {
      console.warn(
        "[notify] no email for reporter — is SUPABASE_SERVICE_ROLE_KEY set?"
      );
      continue;
    }

    const result = await sendMatchEmail({
      to,
      lostTitle: lost.title,
      foundTitle: found.title,
      foundLocation: found.location,
      similarity: match.similarity_score,
      itemUrl: appUrl(`/items/${match.found_item_id}`),
    });

    if (result.sent) {
      await supabase
        .from("matches")
        .update({ notified_at: new Date().toISOString() })
        .eq("id", match.id);
    }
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
    .select("type, title, description, category, color, reporter_id")
    .eq("id", itemId)
    .single<
      Pick<
        Item,
        "type" | "title" | "description" | "category" | "color" | "reporter_id"
      >
    >();

  if (!item) return { error: "Item not found." };

  // These questions are the anti-false-claim check. Showing them to anyone
  // would hand a would-be false claimant the exact script they'll be asked.
  if (item.reporter_id !== user.id) {
    return { error: "Only the person who filed this report can generate verification questions." };
  }

  // Only meaningful on a found item: the finder screens whoever claims it. On a
  // lost report the reporter is the owner, so there is nobody to verify.
  // Enforced here too because server actions are public POST endpoints — the UI
  // gate is not a security boundary.
  if (item.type !== "found") {
    return { error: "Verification questions only apply to found items." };
  }

  try {
    const questions = await generateClaimQuestions(item);
    return { questions };
  } catch (err) {
    console.error("Claim question generation failed", err);
    return { error: "Couldn't generate questions right now." };
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { generateClaimQuestions } from "@/lib/groq";
import { sendClaimApprovedEmail } from "@/lib/notify";
import type { Item } from "@/lib/types";

/**
 * Claim workflow.
 *
 * On question secrecy: the questions themselves are readable by any signed-in
 * user, and that's fine — knowing "is there a scratch on the back?" doesn't
 * tell you the answer. What must stay private is the *answers*, and those live
 * in `claims`, which only the claimant and the finder can read.
 *
 * Every action re-checks authorisation server-side. Server Actions are public
 * POST endpoints; the UI gating is not a security boundary.
 */

export type ClaimQuestionsResult =
  | { questions: string[] }
  | { error: string };

/** Generates the item's questions once, then reuses them for every claimant. */
export async function ensureClaimQuestionsAction(
  itemId: string
): Promise<ClaimQuestionsResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: item } = await supabase
    .from("items")
    .select("id, type, title, description, category, color, claim_questions")
    .eq("id", itemId)
    .single<
      Pick<Item, "id" | "type" | "title" | "description" | "category" | "color"> & {
        claim_questions: string[] | null;
      }
    >();

  if (!item) return { error: "Item not found." };
  if (item.type !== "found") {
    return { error: "Only found items can be claimed." };
  }

  if (item.claim_questions?.length) {
    return { questions: item.claim_questions };
  }

  try {
    const questions = await generateClaimQuestions(item);
    // Best-effort persist. Only the reporter may write to the row, so for a
    // claimant this silently no-ops and the questions are generated fresh next
    // time — acceptable, and avoids needing a broader update policy.
    await supabase
      .from("items")
      .update({ claim_questions: questions })
      .eq("id", itemId);
    return { questions };
  } catch (err) {
    console.error("Claim question generation failed", err);
    return { error: "Couldn't generate questions right now." };
  }
}

export type ClaimActionState = { error: string } | { ok: true } | undefined;

export async function submitClaimAction(
  _prev: ClaimActionState,
  formData: FormData
): Promise<ClaimActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const itemId = String(formData.get("item_id") ?? "");
  const note = String(formData.get("note") ?? "").trim() || null;

  const questions = formData.getAll("question").map(String);
  const answers = formData.getAll("answer").map((a) => String(a).trim());

  if (!itemId || questions.length === 0) return { error: "Invalid claim." };
  if (answers.some((a) => !a)) {
    return { error: "Please answer every question." };
  }

  const { data: item } = await supabase
    .from("items")
    .select("id, type, reporter_id, status")
    .eq("id", itemId)
    .single<Pick<Item, "id" | "type" | "reporter_id" | "status">>();

  if (!item) return { error: "Item not found." };
  if (item.type !== "found") return { error: "Only found items can be claimed." };
  if (item.reporter_id === user.id) {
    return { error: "You reported this item — you can't claim it." };
  }
  if (item.status === "returned" || item.status === "claimed") {
    return { error: "This item has already been claimed or returned." };
  }

  const paired = questions.map((q, i) => ({ question: q, answer: answers[i] ?? "" }));

  const { error } = await supabase.from("claims").insert({
    item_id: itemId,
    claimant_id: user.id,
    answers: paired,
    note,
  });

  if (error) {
    // 23505 = unique_violation on (item_id, claimant_id)
    if (error.code === "23505") {
      return { error: "You've already filed a claim on this item." };
    }
    console.error("Claim insert failed", error);
    return { error: "Couldn't file the claim. Try again." };
  }

  revalidatePath(`/items/${itemId}`);
  return { ok: true };
}

export async function decideClaimAction(
  claimId: string,
  decision: "approved" | "rejected"
): Promise<{ error: string } | { ok: true }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: claim } = await supabase
    .from("claims")
    .select("id, item_id, claimant_id")
    .eq("id", claimId)
    .single<{ id: string; item_id: string; claimant_id: string }>();

  if (!claim) return { error: "Claim not found." };

  const { data: item } = await supabase
    .from("items")
    .select("id, reporter_id, title, type")
    .eq("id", claim.item_id)
    .single<Pick<Item, "id" | "reporter_id" | "title" | "type">>();

  if (!item || item.reporter_id !== user.id) {
    return { error: "Only the person who found this item can decide a claim." };
  }

  const { error } = await supabase
    .from("claims")
    .update({ status: decision, decided_at: new Date().toISOString() })
    .eq("id", claimId);

  if (error) {
    console.error("Claim decision failed", error);
    return { error: "Couldn't record the decision." };
  }

  if (decision === "approved") {
    // Status goes to "claimed" — physical handover still needs both parties
    // to confirm via the handovers table before it becomes "returned".
    await supabase.from("items").update({ status: "claimed" }).eq("id", item.id);

    // Create handover record
    const admin = createAdminClient();
    if (admin) {
      const { error: handoverError } = await admin.from("handovers").insert({
        claim_id: claimId,
        item_id: item.id,
        finder_id: user.id,
        claimant_id: claim.claimant_id,
      });

      if (handoverError) {
        console.error("Handover creation failed", handoverError);
      } else {
        // Send approval emails with contact details
        const [finderProfile, claimantProfile, finderAuth, claimantAuth] =
          await Promise.all([
            admin.from("profiles").select("full_name, phone").eq("id", user.id).single(),
            admin.from("profiles").select("full_name, phone").eq("id", claim.claimant_id).single(),
            admin.auth.admin.getUserById(user.id),
            admin.auth.admin.getUserById(claim.claimant_id),
          ]);

        const finderEmail = finderAuth.data?.user?.email;
        const claimantEmail = claimantAuth.data?.user?.email;

        if (finderEmail && claimantEmail) {
          await sendClaimApprovedEmail({
            finderEmail,
            claimantEmail,
            itemTitle: item.title,
            finderName: finderProfile.data?.full_name ?? "the finder",
            finderPhone: finderProfile.data?.phone ?? undefined,
            claimantName: claimantProfile.data?.full_name ?? "the claimant",
            claimantPhone: claimantProfile.data?.phone ?? undefined,
            itemUrl: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/items/${item.id}`,
          });
        }
      }
    }
  }

  revalidatePath(`/items/${item.id}`);
  return { ok: true };
}

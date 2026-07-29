import { NextResponse } from "next/server";
import { createClient } from "@/lib/server";
import { createAdminClient } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }

  const body = await request.json();
  const { handoverId, location, note } = body as {
    handoverId: string;
    location: string | null;
    note: string | null;
  };

  if (!handoverId) {
    return NextResponse.json({ error: "Missing handover ID." }, { status: 400 });
  }

  // Use admin client to bypass RLS and read the handover
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Server config error." }, { status: 500 });
  }

  const { data: handover, error: fetchError } = await admin
    .from("handovers")
    .select("id, item_id, finder_id, claimant_id, finder_confirmed_at, claimant_confirmed_at")
    .eq("id", handoverId)
    .single();

  if (fetchError || !handover) {
    return NextResponse.json({ error: "Handover not found." }, { status: 404 });
  }

  const isFinder = user.id === handover.finder_id;
  const isClaimant = user.id === handover.claimant_id;
  if (!isFinder && !isClaimant) {
    return NextResponse.json({ error: "Not part of this handover." }, { status: 403 });
  }

  const now = new Date().toISOString();
  const update: Record<string, string | null> = {};

  if (isFinder) {
    update.finder_confirmed_at = now;
  } else {
    update.claimant_confirmed_at = now;
  }

  if (location) update.location = location;
  if (note) update.note = note;

  // Check if both have now confirmed
  const newFinderConfirmed = isFinder ? now : handover.finder_confirmed_at;
  const newClaimantConfirmed = isClaimant ? now : handover.claimant_confirmed_at;
  if (newFinderConfirmed && newClaimantConfirmed) {
    update.completed_at = now;
  }

  const { error: updateError } = await admin
    .from("handovers")
    .update(update)
    .eq("id", handoverId);

  if (updateError) {
    console.error("Handover update failed", updateError);
    return NextResponse.json({ error: "Couldn't update handover." }, { status: 500 });
  }

  // If completed, mark item as returned
  if (newFinderConfirmed && newClaimantConfirmed) {
    await admin
      .from("items")
      .update({ status: "returned" })
      .eq("id", handover.item_id);
  }

  return NextResponse.json({ ok: true });
}

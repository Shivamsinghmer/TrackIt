"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

type Handover = {
  id: string;
  finder_id: string;
  claimant_id: string;
  finder_confirmed_at: string | null;
  claimant_confirmed_at: string | null;
  completed_at: string | null;
  location: string | null;
  note: string | null;
};

export function HandoverSection({
  handover,
  userId,
  itemId,
}: {
  handover: Handover | null;
  userId: string;
  itemId: string;
}) {
  if (!handover) return null;

  const isFinder = userId === handover.finder_id;
  const isClaimant = userId === handover.claimant_id;
  const myConfirmed = isFinder
    ? handover.finder_confirmed_at
    : handover.claimant_confirmed_at;
  const otherConfirmed = isFinder
    ? handover.claimant_confirmed_at
    : handover.finder_confirmed_at;
  const isCompleted = !!handover.completed_at;

  return (
    <section className="flex flex-col gap-3 border border-border bg-card p-4 shadow-xs">
      <h2 className="text-sm font-semibold tracking-wide uppercase">
        Handover
      </h2>

      {isCompleted ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-accent-foreground">
            Handover completed{" "}
            {new Date(handover.completed_at!).toLocaleDateString()}.
          </p>
          {handover.location && (
            <p className="text-sm text-muted-foreground">
              Location: {handover.location}
            </p>
          )}
          {handover.note && (
            <p className="text-sm text-muted-foreground italic">
              &ldquo;{handover.note}&rdquo;
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {myConfirmed
              ? "Waiting for the other party to confirm the handover."
              : "Confirm that the item has been physically handed over."}
          </p>

          {otherConfirmed && (
            <p className="text-sm text-accent-foreground">
              The other party has confirmed the handover.
            </p>
          )}

          {!myConfirmed && (
            <HandoverForm
              handoverId={handover.id}
              itemId={itemId}
            />
          )}
        </div>
      )}
    </section>
  );
}

function HandoverForm({
  handoverId,
  itemId,
}: {
  handoverId: string;
  itemId: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function confirmHandover(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/handover/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handoverId,
          location: String(formData.get("location") ?? "").trim() || null,
          note: String(formData.get("note") ?? "").trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't confirm handover.");
      } else {
        window.location.reload();
      }
    });
  }

  return (
    <form action={confirmHandover} className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="location">Handover location (optional)</Label>
        <Input id="location" name="location" placeholder="e.g. Library front desk" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="note">Note (optional)</Label>
        <Textarea id="note" name="note" rows={2} placeholder="Any details about the handover" />
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Confirming..." : "Confirm handover"}
      </Button>
    </form>
  );
}

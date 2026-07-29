"use client";

import { useActionState, useState, useTransition } from "react";
import {
  ensureClaimQuestionsAction,
  submitClaimAction,
  type ClaimActionState,
} from "@/app/items/claim-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ClaimStatus } from "@/lib/types";

/** Claimant side: answer the finder's questions to prove the item is yours. */
export function ClaimForm({
  itemId,
  existingStatus,
}: {
  itemId: string;
  existingStatus?: ClaimStatus;
}) {
  const [questions, setQuestions] = useState<string[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();
  const [state, formAction, submitting] = useActionState<ClaimActionState, FormData>(
    submitClaimAction,
    undefined
  );

  if (existingStatus) {
    const copy: Record<ClaimStatus, string> = {
      pending: "Your claim is with the finder. You'll hear back once they review it.",
      approved: "Your claim was approved. Arrange the handover with campus security.",
      rejected: "Your claim wasn't approved. If you think that's wrong, contact campus security.",
    };
    return (
      <section className="flex flex-col gap-2 border border-border bg-card p-4 shadow-xs">
        <h2 className="text-sm font-semibold tracking-wide uppercase">Your claim</h2>
        <p className="text-sm text-muted-foreground">{copy[existingStatus]}</p>
      </section>
    );
  }

  if (state && "ok" in state) {
    return (
      <section className="flex flex-col gap-2 border border-border bg-card p-4 shadow-xs">
        <h2 className="text-sm font-semibold tracking-wide uppercase">Claim filed</h2>
        <p className="text-sm text-muted-foreground">
          Sent to the person who handed this in. They&apos;ll compare your answers
          against the item itself.
        </p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 border border-border bg-card p-4 shadow-xs">
      <div>
        <h2 className="text-sm font-semibold tracking-wide uppercase">Is this yours?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Answer a few questions only the owner could know. The finder checks your
          answers against the item before handing it over.
        </p>
      </div>

      {!questions && (
        <>
          {loadError && <p className="text-sm text-destructive">{loadError}</p>}
          <Button
            variant="outline"
            className="self-start"
            disabled={loading}
            onClick={() =>
              startLoading(async () => {
                setLoadError(null);
                const result = await ensureClaimQuestionsAction(itemId);
                if ("error" in result) setLoadError(result.error);
                else setQuestions(result.questions);
              })
            }
          >
            {loading ? "Preparing…" : "Start a claim"}
          </Button>
        </>
      )}

      {questions && (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="item_id" value={itemId} />
          {questions.map((q, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <input type="hidden" name="question" value={q} />
              <Label htmlFor={`answer-${i}`} className="leading-snug font-normal">
                {i + 1}. {q}
              </Label>
              <Input id={`answer-${i}`} name="answer" required autoComplete="off" />
            </div>
          ))}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="claim-note" className="font-normal">
              Anything else? <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea id="claim-note" name="note" rows={2} />
          </div>
          {state && "error" in state && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={submitting} className="self-start">
            {submitting ? "Sending…" : "Submit claim"}
          </Button>
        </form>
      )}
    </section>
  );
}

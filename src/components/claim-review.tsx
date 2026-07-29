"use client";

import { useState, useTransition } from "react";
import { decideClaimAction } from "@/app/items/claim-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Claim } from "@/lib/types";

/** Finder side: read each claimant's answers and decide. */
export function ClaimReview({ claims }: { claims: Claim[] }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deciding, setDeciding] = useState<string | null>(null);

  function decide(claimId: string, decision: "approved" | "rejected") {
    setError(null);
    setDeciding(claimId);
    startTransition(async () => {
      const result = await decideClaimAction(claimId, decision);
      if ("error" in result) setError(result.error);
      setDeciding(null);
    });
  }

  if (claims.length === 0) {
    return (
      <section className="flex flex-col gap-2 border border-border bg-card p-4 shadow-xs">
        <h2 className="text-sm font-semibold tracking-wide uppercase">Claims</h2>
        <p className="text-sm text-muted-foreground">
          Nobody has claimed this yet. If someone does, their answers appear here
          for you to check against the item.
        </p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 border border-border bg-card p-4 shadow-xs">
      <div>
        <h2 className="text-sm font-semibold tracking-wide uppercase">
          Claims ({claims.length})
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Compare each answer against the item in front of you. Approving marks it
          returned and removes it from matching.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {claims.map((claim) => (
        <article
          key={claim.id}
          className="flex flex-col gap-3 border border-border bg-background p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              Filed {new Date(claim.created_at).toLocaleDateString()}
            </span>
            <Badge
              className={
                claim.status === "approved"
                  ? "bg-accent text-accent-foreground"
                  : claim.status === "rejected"
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-muted text-muted-foreground"
              }
            >
              {claim.status}
            </Badge>
          </div>

          <dl className="flex flex-col gap-2 text-sm">
            {claim.answers.map((a, i) => (
              <div key={i} className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">{a.question}</dt>
                <dd className="font-medium">{a.answer}</dd>
              </div>
            ))}
          </dl>

          {claim.note && (
            <p className="text-sm text-muted-foreground italic">
              &ldquo;{claim.note}&rdquo;
            </p>
          )}

          {claim.status === "pending" && (
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={pending && deciding === claim.id}
                onClick={() => decide(claim.id, "approved")}
              >
                Approve &amp; mark returned
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={pending && deciding === claim.id}
                onClick={() => decide(claim.id, "rejected")}
              >
                Reject
              </Button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

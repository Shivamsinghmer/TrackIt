"use client";

import { useState, useTransition } from "react";
import { getClaimQuestionsAction } from "@/app/items/actions";
import { Button } from "@/components/ui/button";

export function ClaimAssistant({ itemId }: { itemId: string }) {
  const [questions, setQuestions] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await getClaimQuestionsAction(itemId);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setQuestions(result.questions);
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium">Verify a claim</h2>
          <p className="text-xs text-muted-foreground">
            AI-generated challenge questions to confirm the real owner before
            handing the item over.
          </p>
        </div>
        {!questions && (
          <Button variant="outline" size="sm" onClick={handleClick} disabled={pending}>
            {pending ? "Generating…" : "Generate questions"}
          </Button>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {questions && (
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
          {questions.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

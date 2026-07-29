"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createItemAction } from "@/app/items/actions";
import type { AssistantDraft } from "@/lib/types";

type ChatEntry = {
  role: "user" | "assistant";
  content: string;
  results?: { id: string; title: string; description: string; similarity: number }[];
  draft?: AssistantDraft;
};

export function AssistantChat() {
  const [entries, setEntries] = useState<ChatEntry[]>([
    {
      role: "assistant",
      content:
        "Hi — tell me what you lost or found, and I'll search existing reports or help you file one.",
    },
  ]);
  const [input, setInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [submittedDrafts, setSubmittedDrafts] = useState<Set<number>>(new Set());

  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    const next: ChatEntry[] = [...entries, { role: "user", content: text }];
    setEntries(next);
    setInput("");

    startTransition(async () => {
      try {
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: next.map((e) => ({ role: e.role, content: e.content })),
          }),
        });

        if (!res.ok) {
          setEntries((cur) => [
            ...cur,
            {
              role: "assistant",
              content:
                res.status === 401
                  ? "Your session expired — please sign in again."
                  : "Something went wrong — try again.",
            },
          ]);
          return;
        }

        const data = await res.json();
        setEntries((cur) => [
          ...cur,
          { role: "assistant", content: data.reply, results: data.results, draft: data.draft },
        ]);
      } catch {
        setEntries((cur) => [
          ...cur,
          { role: "assistant", content: "Couldn't reach the assistant — try again." },
        ]);
      }
    });
  }

  function submitDraft(draft: AssistantDraft, index: number) {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("type", draft.type);
      formData.set("title", draft.title);
      formData.set("description", draft.description);
      if (draft.category) formData.set("category", draft.category);
      if (draft.color) formData.set("color", draft.color);
      if (draft.location) formData.set("location", draft.location);
      setSubmittedDrafts((cur) => new Set(cur).add(index));
      await createItemAction(undefined, formData);
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
        {entries.map((entry, i) => (
          <div
            key={i}
            className={
              entry.role === "user"
                ? "ml-auto max-w-[80%] rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
                : "mr-auto flex max-w-[85%] flex-col gap-3"
            }
          >
            {entry.role === "assistant" ? (
              <div className="rounded-lg bg-secondary px-4 py-2 text-sm">{entry.content}</div>
            ) : (
              entry.content
            )}

            {entry.results && entry.results.length > 0 && (
              <div className="flex flex-col gap-2">
                {entry.results.map((r) => (
                  <Link
                    key={r.id}
                    href={`/items/${r.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm hover:bg-secondary"
                  >
                    <span className="font-medium">{r.title}</span>
                    <Badge className="bg-accent text-accent-foreground">
                      {Math.round(r.similarity * 100)}% match
                    </Badge>
                  </Link>
                ))}
              </div>
            )}

            {entry.draft && (
              <div className="flex flex-col gap-2 rounded-lg border border-border p-3 text-sm">
                <span className="font-medium">{entry.draft.title}</span>
                <p className="text-muted-foreground">{entry.draft.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline">{entry.draft.type}</Badge>
                  {entry.draft.category && <Badge variant="outline">{entry.draft.category}</Badge>}
                  {entry.draft.location && <Badge variant="outline">{entry.draft.location}</Badge>}
                </div>
                <Button
                  size="sm"
                  disabled={pending || submittedDrafts.has(i)}
                  onClick={() => submitDraft(entry.draft!, i)}
                >
                  {submittedDrafts.has(i) ? "Submitted" : "Submit this report"}
                </Button>
              </div>
            )}
          </div>
        ))}
        {pending && <p className="text-sm text-muted-foreground">Thinking…</p>}
      </div>

      <form onSubmit={send} className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. I lost a blue water bottle near the gym yesterday"
          className="flex-1"
        />
        <Button type="submit" disabled={pending || !input.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}

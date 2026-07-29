"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Textarea } from "@/components/ui/textarea";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createItemAction } from "@/app/items/actions";
import type { AssistantDraft } from "@/lib/types";

type ChatEntry = {
  role: "user" | "assistant";
  content: string;
  results?: { id: string; title: string; description: string; similarity: number }[];
  draft?: AssistantDraft;
};

const STARTERS = [
  "I lost a blue water bottle near the gym yesterday",
  "I found a set of keys outside the library",
  "Has anyone handed in a black wallet?",
];

export function AssistantChat() {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [submittedDrafts, setSubmittedDrafts] = useState<Set<number>>(new Set());

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;

    const next: ChatEntry[] = [...entries, { role: "user", content: trimmed }];
    setEntries(next);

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
          {
            role: "assistant",
            content: data.reply,
            results: data.results,
            draft: data.draft,
          },
        ]);
      } catch {
        setEntries((cur) => [
          ...cur,
          { role: "assistant", content: "Couldn't reach the assistant — try again." },
        ]);
      }
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    send(input);
    setInput("");
  }

  // Enter sends, Shift+Enter breaks the line — the convention for chat
  // composers, and the textarea grows with the content.
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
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
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent>
          {entries.length === 0 ? (
            <ConversationEmptyState
              icon={<SearchIcon className="size-6" />}
              title="What did you lose?"
              description="Describe it in your own words — I'll search what's been handed in, or file the report for you."
            />
          ) : (
            entries.map((entry, i) => (
              <Message key={i} from={entry.role}>
                <MessageContent>
                  {entry.content}

                  {entry.results && entry.results.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2">
                      {entry.results.map((r) => (
                        <Link
                          key={r.id}
                          href={`/items/${r.id}`}
                          className="flex items-center justify-between gap-3 border border-border bg-background p-3 text-sm transition-colors hover:bg-secondary"
                        >
                          <span className="min-w-0 flex-1 truncate font-medium">
                            {r.title}
                          </span>
                          <Badge className="bg-accent text-accent-foreground">
                            {Math.round(r.similarity * 100)}%
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  )}

                  {entry.draft && (
                    <div className="mt-3 flex flex-col gap-2 border border-border bg-background p-3 text-sm">
                      <span className="font-medium">{entry.draft.title}</span>
                      <p className="text-muted-foreground">
                        {entry.draft.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="outline">{entry.draft.type}</Badge>
                        {entry.draft.category && (
                          <Badge variant="outline">{entry.draft.category}</Badge>
                        )}
                        {entry.draft.location && (
                          <Badge variant="outline">{entry.draft.location}</Badge>
                        )}
                      </div>
                      <Button
                        size="sm"
                        className="self-start"
                        disabled={pending || submittedDrafts.has(i)}
                        onClick={() => submitDraft(entry.draft!, i)}
                      >
                        {submittedDrafts.has(i) ? "Submitted" : "Submit this report"}
                      </Button>
                    </div>
                  )}
                </MessageContent>
              </Message>
            ))
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {entries.length === 0 && (
        <Suggestions>
          {STARTERS.map((s) => (
            <Suggestion key={s} suggestion={s} onClick={send} />
          ))}
        </Suggestions>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border border-border bg-card p-2 shadow-xs"
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Describe the item, where and when…"
          aria-label="Message the assistant"
          className="max-h-40 min-h-9 flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
        <Button type="submit" disabled={pending || !input.trim()}>
          {pending ? "Sending…" : "Send"}
        </Button>
      </form>
    </div>
  );
}

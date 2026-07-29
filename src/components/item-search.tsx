"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { searchItemsAction, type SearchResult } from "@/app/items/actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ItemType } from "@/lib/types";

export function ItemSearch() {
  const [searchType, setSearchType] = useState<ItemType>("found");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [pending, startTransition] = useTransition();

  function runSearch(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const data = await searchItemsAction(query, searchType);
      setResults(data);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Tabs
        value={searchType}
        onValueChange={(v) => {
          setSearchType(v as ItemType);
          setResults(null);
        }}
      >
        <TabsList>
          <TabsTrigger value="found">I lost something — search found items</TabsTrigger>
          <TabsTrigger value="lost">I found something — search lost reports</TabsTrigger>
        </TabsList>
      </Tabs>

      <form onSubmit={runSearch} className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Try "black wallet near library"'
          className="flex-1"
        />
        <Button type="submit" disabled={pending || !query.trim()}>
          {pending ? "Searching…" : "Search"}
        </Button>
      </form>

      {results !== null && (
        <div className="flex flex-col gap-3">
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No close matches yet. Try different wording, or check back
              later.
            </p>
          ) : (
            results.map((r) => (
              <Link
                key={r.id}
                href={`/items/${r.id}`}
                className="flex gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-surface"
              >
                {r.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.image_url}
                    alt=""
                    className="size-16 shrink-0 rounded-md border border-border object-cover"
                  />
                ) : (
                  <div className="size-16 shrink-0 rounded-md bg-surface" />
                )}
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{r.title}</span>
                    <Badge className="bg-accent text-accent-foreground">
                      {Math.round(r.similarity * 100)}% match
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {r.description}
                  </p>
                  {r.location && (
                    <span className="text-xs text-muted-foreground">
                      {r.location}
                    </span>
                  )}
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

import Link from "next/link";
import { createClient } from "@/lib/server";
import { AppHeader } from "@/components/app-header";
import { ItemSearch } from "@/components/item-search";
import { Badge } from "@/components/ui/badge";
import type { Item } from "@/lib/types";

export default async function ItemsPage() {
  const supabase = await createClient();
  const { data: recentItems } = await supabase
    .from("items")
    .select("id, type, title, description, location, image_url, status, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(12);

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-12">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold">Search reports</h1>
          <p className="text-sm text-muted-foreground">
            Describe what you&apos;re looking for — AI matches text against
            photos too.
          </p>
        </div>

        <ItemSearch />

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Recent reports
          </h2>
          {!recentItems?.length ? (
            <p className="text-sm text-muted-foreground">
              No reports yet. Be the first to{" "}
              <Link href="/items/new" className="underline underline-offset-4">
                report an item
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {(recentItems as Item[]).map((item) => (
                <Link
                  key={item.id}
                  href={`/items/${item.id}`}
                  className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-secondary"
                >
                  {item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt=""
                      className="size-10 shrink-0 rounded-md border border-border object-cover"
                    />
                  ) : (
                    <div className="size-10 shrink-0 rounded-md bg-secondary" />
                  )}
                  <div className="flex flex-1 flex-col">
                    <span className="text-sm font-medium">{item.title}</span>
                    {item.location && (
                      <span className="text-xs text-muted-foreground">
                        {item.location}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={
                        item.type === "lost"
                          ? "border-destructive/30 text-destructive"
                          : "border-accent-foreground/40 text-accent-foreground"
                      }
                    >
                      {item.type}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {item.status}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

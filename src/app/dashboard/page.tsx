import Link from "next/link";
import { createClient } from "@/lib/server";
import { AppHeader } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Item } from "@/lib/types";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: myItems } = user
    ? await supabase
        .from("items")
        .select("id, type, title, status, created_at")
        .eq("reporter_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5)
        .returns<Pick<Item, "id" | "type" | "title" | "status" | "created_at">[]>()
    : { data: [] };

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-16">
        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/items/new?type=lost"
            className={cn(buttonVariants({ size: "lg" }), "flex-1")}
          >
            I lost something
          </Link>
          <Link
            href="/items/new?type=found"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "flex-1")}
          >
            I found something
          </Link>
        </div>
        <Link
          href="/items"
          className="text-center text-sm text-muted-foreground underline underline-offset-4"
        >
          Or search existing reports
        </Link>

        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-sm font-medium tracking-wide text-muted-foreground uppercase">
            Your reports
          </h2>
          {!myItems?.length ? (
            <p className="text-sm text-muted-foreground">
              Nothing reported yet — your lost and found submissions will
              show up here.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {myItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/items/${item.id}`}
                  className="flex items-center justify-between rounded-lg border border-border p-3 text-sm transition-colors hover:bg-secondary"
                >
                  <span className="font-medium">{item.title}</span>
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
      </main>
    </div>
  );
}

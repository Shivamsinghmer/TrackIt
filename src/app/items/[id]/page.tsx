import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/server";
import { AppHeader } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { ClaimAssistant } from "@/components/claim-assistant";
import { ClaimForm } from "@/components/claim-form";
import { ClaimReview } from "@/components/claim-review";
import { HandoverSection } from "@/components/handover-confirm";
import { ITEM_COLUMNS, type Claim, type Item } from "@/lib/types";

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: item } = await supabase
    .from("items")
    .select(ITEM_COLUMNS)
    .eq("id", id)
    .single<Item>();

  if (!item) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isReporter = user?.id === item.reporter_id;
  // Challenge questions are a tool for the *finder* to screen someone claiming
  // the item. On a lost report the reporter is already the owner, so there is
  // nobody to verify and the panel is meaningless.
  const canVerifyClaims = isReporter && item.type === "found";
  // Anyone signed in who didn't report a found item can claim it.
  const canClaim = Boolean(user) && item.type === "found" && !isReporter;

  // RLS returns only what the viewer is allowed to see: the finder gets every
  // claim on their item, a claimant gets just their own. One query, both cases.
  const { data: claimsRaw } = await supabase
    .from("claims")
    .select("id, item_id, claimant_id, answers, status, note, created_at, decided_at")
    .eq("item_id", id)
    .order("created_at", { ascending: false })
    .returns<Claim[]>();
  const claims = claimsRaw ?? [];
  const myClaim = claims.find((c) => c.claimant_id === user?.id);

  const matchColumn = item.type === "lost" ? "lost_item_id" : "found_item_id";
  const otherColumn = item.type === "lost" ? "found_item_id" : "lost_item_id";

  const { data: matchRowsRaw } = await supabase
    .from("matches")
    .select(`similarity_score, ${otherColumn}`)
    .eq(matchColumn, id)
    .order("similarity_score", { ascending: false });

  const matchRows = (matchRowsRaw ?? []) as unknown as Record<string, string | number>[];
  const otherIds = matchRows.map((m) => m[otherColumn] as string);

  const { data: matchedItems } = otherIds.length
    ? await supabase.from("items").select(ITEM_COLUMNS).in("id", otherIds).returns<Item[]>()
    : { data: [] as Item[] };

  const matches = matchRows.map((m) => ({
    similarity: m.similarity_score as number,
    item: matchedItems?.find((i) => i.id === m[otherColumn]),
  }));

  // Fetch handover for items in claimed/returned status
  const { data: handover } = item.status === "claimed" || item.status === "returned"
    ? await supabase
        .from("handovers")
        .select("*")
        .eq("item_id", id)
        .single()
    : { data: null };

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-12">
        <Link href="/items" className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to search
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row">
          {item.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image_url}
              alt={item.title}
              className="size-full max-w-xs shrink-0 rounded-lg border border-border object-cover sm:size-48"
            />
          ) : (
            <div className="size-48 shrink-0 rounded-lg bg-secondary" />
          )}
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center gap-2">
              <Badge
                className={
                  item.type === "lost"
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-accent text-accent-foreground"
                }
              >
                {item.type}
              </Badge>
              {item.category && <Badge variant="outline">{item.category}</Badge>}
              <Badge
                className={
                  item.status === "returned"
                    ? "bg-accent text-accent-foreground"
                    : item.status === "claimed"
                      ? "bg-muted text-muted-foreground"
                      : "bg-muted text-muted-foreground"
                }
              >
                {item.status}
              </Badge>
            </div>
            <h1 className="text-xl font-semibold">{item.title}</h1>
            <p className="text-sm text-muted-foreground">{item.description}</p>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              {item.location && (
                <>
                  <dt className="text-muted-foreground">Location</dt>
                  <dd>{item.location}</dd>
                </>
              )}
              {item.color && (
                <>
                  <dt className="text-muted-foreground">Color</dt>
                  <dd>{item.color}</dd>
                </>
              )}
              <dt className="text-muted-foreground">Date</dt>
              <dd>{item.item_date}</dd>
            </dl>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Possible matches
          </h2>
          {matches.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No AI matches found yet. New reports are checked automatically.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {matches.map(
                (m) =>
                  m.item && (
                    <Link
                      key={m.item.id}
                      href={`/items/${m.item.id}`}
                      className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-secondary"
                    >
                      {m.item.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.item.image_url}
                          alt=""
                          className="size-10 shrink-0 rounded-md border border-border object-cover"
                        />
                      ) : (
                        <div className="size-10 shrink-0 rounded-md bg-secondary" />
                      )}
                      <div className="flex flex-1 flex-col">
                        <span className="text-sm font-medium">{m.item.title}</span>
                        {m.item.location && (
                          <span className="text-xs text-muted-foreground">
                            {m.item.location}
                          </span>
                        )}
                      </div>
                      <Badge className="bg-accent text-accent-foreground">
                        {Math.round(m.similarity * 100)}% match
                      </Badge>
                    </Link>
                  )
              )}
            </div>
          )}
        </div>

        {canClaim && (
          <ClaimForm itemId={item.id} existingStatus={myClaim?.status} />
        )}

        {canVerifyClaims && <ClaimReview claims={claims} />}
        {canVerifyClaims && <ClaimAssistant itemId={item.id} />}

        {user && handover && (
          <HandoverSection handover={handover} userId={user.id} itemId={item.id} />
        )}
      </div>
    </div>
  );
}

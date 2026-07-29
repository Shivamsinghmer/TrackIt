import type { ReactNode } from "react";

/**
 * Feature grid for the landing page. The mini interfaces inside each card are
 * built from real markup rather than screenshots so they stay sharp, theme with
 * the brand tokens, and never ship as stale images.
 */

function Card({
  title,
  body,
  children,
  planned = false,
  className = "",
}: {
  title: string;
  body: string;
  children: ReactNode;
  planned?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-4 border border-border bg-card p-5 shadow-xs md:p-6 ${className}`}
    >
      <div className="flex flex-col gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold tracking-wide uppercase">
          {title}
          {planned && <Chip>Planned</Chip>}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
      <div className="mt-auto overflow-hidden border border-border bg-secondary p-4">
        {children}
      </div>
    </div>
  );
}

function Chip({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "accent";
}) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    accent: "bg-accent text-accent-foreground",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function Thumb({ tone = "var(--muted)" }: { tone?: string }) {
  return (
    <span
      aria-hidden
      className="block size-8 shrink-0 border border-border"
      style={{ background: tone }}
    />
  );
}

export function FeatureBento() {
  return (
    <div className="grid gap-4 md:grid-cols-6">
      {/* Row 1 */}
      <Card
        className="md:col-span-2"
        title="Visual matching"
        body="Photos are embedded and compared against every report on the opposite list."
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <Thumb tone="var(--muted)" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[11px] font-bold">Steel water bottle</span>
              <span className="truncate text-[10px] text-muted-foreground">
                Lost · Gym
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 pl-4">
            <span aria-hidden className="h-4 w-px bg-accent-foreground/50" />
            <Chip tone="accent">87% match</Chip>
          </div>
          <div className="flex items-center gap-2.5">
            <Thumb tone="var(--accent)" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[11px] font-bold">Silver flask</span>
              <span className="truncate text-[10px] text-muted-foreground">
                Found · Library desk
              </span>
            </div>
          </div>
        </div>
      </Card>

      <Card
        className="md:col-span-2"
        title="Plain-language search"
        body="Describe it the way you'd say it out loud. No categories, no filters."
      >
        <div className="flex flex-col gap-2.5">
          <div className="border border-border bg-card px-2.5 py-1.5 text-[11px] text-foreground">
            black wallet near the library
          </div>
          {[
            ["Leather bifold", "92%"],
            ["Card holder, black", "64%"],
          ].map(([label, score]) => (
            <div key={label} className="flex items-center gap-2">
              <Thumb tone="var(--muted)" />
              <span className="flex-1 truncate text-[11px]">{label}</span>
              <Chip tone="accent">{score}</Chip>
            </div>
          ))}
        </div>
      </Card>

      <Card
        className="md:col-span-2"
        title="Claim verification"
        body="Questions generated from details that were never shown publicly."
      >
        <ul className="flex flex-col gap-2">
          {[
            "What's tucked in the card slot?",
            "Any marks on the back?",
            "What time did you lose it?",
          ].map((q) => (
            <li key={q} className="flex items-start gap-2">
              <span
                aria-hidden
                className="mt-[3px] size-3.5 shrink-0 rounded-full border border-accent-foreground/50 bg-accent"
              />
              <span className="text-[11px] leading-snug text-foreground">{q}</span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Row 2 */}
      <Card
        className="md:col-span-3"
        title="Conversational reporting"
        body="Tell the assistant what happened; it files the report or runs the search for you."
      >
        <div className="flex flex-col gap-2">
          <div className="ml-auto max-w-[80%] bg-primary px-2.5 py-1.5 text-[11px] text-primary-foreground">
            I left my blue umbrella in the canteen yesterday
          </div>
          <div className="mr-auto max-w-[85%] border border-border bg-card px-2.5 py-1.5 text-[11px] text-foreground">
            Two umbrellas were handed in near there. Want me to file the report
            as well?
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Chip tone="accent">search_items</Chip>
            <Chip tone="muted">draft_report</Chip>
          </div>
        </div>
      </Card>

      <Card
        className="md:col-span-3"
        title="Where things go missing"
        planned
        body="Recovery rates and loss hotspots, so campus staff can act on the pattern. Figures shown are illustrative."
      >
        <div className="flex flex-col gap-2.5">
          {[
            ["Library", 82],
            ["Canteen", 61],
            ["Sports ground", 38],
            ["Hostel block C", 24],
          ].map(([label, pct]) => (
            <div key={label as string} className="flex items-center gap-3">
              <span className="w-24 shrink-0 truncate text-[11px] text-muted-foreground">
                {label}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden bg-muted">
                <span
                  className="block h-full bg-accent-foreground"
                  style={{ width: `${pct}%` }}
                />
              </span>
              <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                {pct}%
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

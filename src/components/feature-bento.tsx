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
  className = "",
}: {
  title: string;
  body: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-4 rounded-2xl border border-[#f4f1f2]/10 bg-[#131011] p-5 md:p-6 ${className}`}
    >
      <div className="flex flex-col gap-2">
        <h3 className="font-heading text-lg font-medium tracking-wide uppercase">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-[#f4f1f2]/60">{body}</p>
      </div>
      <div className="mt-auto overflow-hidden rounded-xl border border-[#f4f1f2]/10 bg-[#0d0a0b] p-4">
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
  tone?: "muted" | "rose" | "teal" | "green";
}) {
  const tones = {
    muted: "bg-[#f4f1f2]/10 text-[#f4f1f2]/70",
    rose: "bg-[#ca5a89]/20 text-[#f075a8]",
    teal: "bg-[#20acb3]/20 text-[#5fd0d6]",
    green: "bg-[#2f9e5f]/20 text-[#6ede9b]",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function Thumb({ tone = "#3a2630" }: { tone?: string }) {
  return (
    <span
      aria-hidden
      className="block size-8 shrink-0 rounded-md"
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
            <Thumb tone="#4a2030" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[11px] font-bold">Steel water bottle</span>
              <span className="truncate text-[10px] text-[#f4f1f2]/45">
                Lost · Gym
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 pl-4">
            <span aria-hidden className="h-4 w-px bg-[#ca5a89]/50" />
            <Chip tone="rose">87% match</Chip>
          </div>
          <div className="flex items-center gap-2.5">
            <Thumb tone="#2f3f42" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[11px] font-bold">Silver flask</span>
              <span className="truncate text-[10px] text-[#f4f1f2]/45">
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
          <div className="rounded-lg border border-[#f4f1f2]/12 bg-[#f4f1f2]/5 px-2.5 py-1.5 text-[11px] text-[#f4f1f2]/80">
            black wallet near the library
          </div>
          {[
            ["Leather bifold", "92%"],
            ["Card holder, black", "64%"],
          ].map(([label, score]) => (
            <div key={label} className="flex items-center gap-2">
              <Thumb tone="#332430" />
              <span className="flex-1 truncate text-[11px]">{label}</span>
              <Chip tone="rose">{score}</Chip>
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
                className="mt-[3px] size-3.5 shrink-0 rounded-full border border-[#f075a8]/50 bg-[#ca5a89]/20"
              />
              <span className="text-[11px] leading-snug text-[#f4f1f2]/75">{q}</span>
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
          <div className="ml-auto max-w-[80%] rounded-lg rounded-br-sm bg-[#7a204a] px-2.5 py-1.5 text-[11px] text-[#f4f1f2]">
            I left my blue umbrella in the canteen yesterday
          </div>
          <div className="mr-auto max-w-[85%] rounded-lg rounded-bl-sm bg-[#f4f1f2]/8 px-2.5 py-1.5 text-[11px] text-[#f4f1f2]/80">
            Two umbrellas were handed in near there. Want me to file the report
            as well?
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Chip tone="teal">search_items</Chip>
            <Chip tone="muted">draft_report</Chip>
          </div>
        </div>
      </Card>

      <Card
        className="md:col-span-3"
        title="Where things go missing"
        body="Recovery rates and loss hotspots, so campus staff can act on the pattern."
      >
        <div className="flex flex-col gap-2.5">
          {[
            ["Library", 82],
            ["Canteen", 61],
            ["Sports ground", 38],
            ["Hostel block C", 24],
          ].map(([label, pct]) => (
            <div key={label as string} className="flex items-center gap-3">
              <span className="w-24 shrink-0 truncate text-[11px] text-[#f4f1f2]/70">
                {label}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#f4f1f2]/8">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-[#7a204a] to-[#f075a8]"
                  style={{ width: `${pct}%` }}
                />
              </span>
              <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-[#f4f1f2]/50">
                {pct}%
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

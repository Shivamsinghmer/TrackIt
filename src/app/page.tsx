import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/server";
import { LandingHero } from "@/components/landing-hero";
import { FeatureBento } from "@/components/feature-bento";
import { GlobeSection } from "@/components/globe-section";
import { LandingOutro } from "@/components/landing-outro";
import { CursorCard } from "@/components/ui/cursor-card";

export const metadata: Metadata = {
  title: "FindIt Campus — AI lost & found for campus",
  description:
    "Report a lost or found item and let AI match it against every other report by photo and description.",
};

// A genuine ordered sequence, so the numbers carry information rather than
// acting as decorative section scaffolding.
const STEPS = [
  {
    n: "1",
    title: "Report it",
    body: "Snap a photo or just describe what you lost or found. Takes under a minute, and the photo is optional.",
  },
  {
    n: "2",
    title: "AI finds the match",
    body: "Every report is compared against the opposite list — image against image, words against words, and words against images.",
  },
  {
    n: "3",
    title: "Verify and collect",
    body: "Answer a couple of ownership questions only the real owner could know, then arrange the handover.",
  },
];

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex flex-1 flex-col bg-[#0b0809] text-[#f4f1f2]">
      <LandingHero signedIn={Boolean(user)} />

      <section className="mx-auto w-full max-w-6xl px-6 py-24 md:px-12 md:py-32">
        <h2 className="font-heading max-w-[16ch] text-[clamp(1.75rem,4.5vw,3rem)] leading-[1.05] font-semibold text-balance uppercase">
          Three steps, start to finish
        </h2>
        <p className="mt-5 max-w-[52ch] leading-relaxed text-[#f4f1f2]/65">
          From the moment something is{" "}
          <CursorCard
            image="/animated-footer/key.svg"
            description="Lost or found, both start the same way: a photo, a sentence, a place."
            href="#report"
            className="text-[#f075a8] hover:bg-[#ca5a89]/20"
          >
            reported
          </CursorCard>{" "}
          to the moment it&apos;s{" "}
          <CursorCard
            image="/animated-footer/magnifier.svg"
            description="Embeddings compare every new report against the opposite list automatically."
            href="#match"
            className="text-[#f075a8] hover:bg-[#ca5a89]/20"
          >
            matched
          </CursorCard>
          , it&apos;s one screen and no paperwork.
        </p>
        <ol className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.n} className="flex flex-col gap-3">
              <span className="font-heading text-4xl leading-none font-medium text-[#ca5a89]">
                {step.n}
              </span>
              <h3 className="font-heading text-xl font-medium tracking-wide uppercase">
                {step.title}
              </h3>
              <p className="leading-relaxed text-[#f4f1f2]/70">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="match"
        className="border-t border-[#f4f1f2]/10 bg-[#0e0a0c]"
      >
        <div className="mx-auto w-full max-w-6xl px-6 py-24 md:px-12 md:py-32">
          <div className="mb-12 flex flex-col gap-4 md:mb-14 md:max-w-[42rem]">
            <h2 className="font-heading text-[clamp(1.75rem,4.5vw,3rem)] leading-[1.05] font-semibold text-balance uppercase">
              What&apos;s doing the work
            </h2>
            <p className="leading-relaxed text-[#f4f1f2]/65">
              One loop: report, match, verify, return. The first four are
              built and running today; the staff analytics view is next.
            </p>
          </div>
          <FeatureBento />
        </div>
      </section>

      <GlobeSection />

      <section
        id="report"
        className="mx-auto flex w-full max-w-6xl flex-col items-start gap-8 border-t border-[#f4f1f2]/10 px-6 py-24 md:px-12 md:py-32"
      >
        <h2 className="font-heading max-w-[18ch] text-[clamp(1.75rem,5vw,3.5rem)] leading-[1.02] font-semibold text-balance uppercase">
          Lost something today?
        </h2>
        <Link
          href={user ? "/items/new?type=lost" : "/auth/sign-up"}
          className="inline-flex h-12 items-center justify-center rounded-lg bg-[#f4f1f2] px-7 text-base font-bold text-[#0b0809] transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#f075a8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0809] focus-visible:outline-none motion-reduce:hover:translate-y-0"
        >
          {user ? "Report an item" : "Get started"}
        </Link>
      </section>

      <LandingOutro />
    </div>
  );
}

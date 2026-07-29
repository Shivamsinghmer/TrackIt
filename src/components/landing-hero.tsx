"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ChromaticWaves from "@/components/chromatic-waves";
import { BrandMark } from "@/components/brand-mark";

// Brand ramp fed to the shader palette, converted from the OKLCH tokens in
// DESIGN.md (the shader parses hex/rgb only, not oklch).
//
// Starts at the mid maroon rather than the deepest one: paletteBias -7 keeps
// the palette index low, so the ramp's bottom end is what actually gets drawn.
// Anchoring it on near-black made the whole field invisible against the
// background.
const WAVE_PALETTE = ["#7a204a", "#ca5a89", "#f075a8", "#fecee4"];

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export function LandingHero({ signedIn }: { signedIn: boolean }) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#0b0809]">
      {/* Decorative generative field. Frozen to a single frame when the
          visitor asks for reduced motion. */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <ChromaticWaves
          cellSize={5}
          paletteBias={-1}
          gamma={3}
          colors={WAVE_PALETTE}
          bgColor="#0b0809"
          play={!reducedMotion}
        />
      </div>

      {/* Scrim: keeps the headline legible over a moving field, and fades the
          hero into the section below. */}
      {/* Art direction, not a flat dim: the copy sits on near-solid ground at
          the left while the field stays fully legible to the right. A uniform
          scrim strong enough for the text would have erased the effect.
          Portrait viewports get a vertical version, since the copy is full-width. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(11,8,9,0.92)_0%,rgba(11,8,9,0.86)_45%,rgba(11,8,9,0.55)_100%)] md:bg-[linear-gradient(95deg,rgba(11,8,9,0.97)_0%,rgba(11,8,9,0.95)_46%,rgba(11,8,9,0.78)_62%,rgba(11,8,9,0.28)_82%,rgba(11,8,9,0.10)_100%)]"
      />
      {/* Protects the nav row and blends the hero into the section below. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-[#0b0809] to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-[#0b0809]"
      />

      <nav className="relative flex items-center justify-between px-6 py-6 md:px-12">
        <span className="flex items-center gap-2 text-[#f4f1f2]">
          <BrandMark className="size-5 text-[#ca5a89]" />
          <span className="font-heading text-lg font-medium tracking-wide uppercase">
            FindIt <span className="text-[#f4f1f2]/60">Campus</span>
          </span>
        </span>
        <Link
          href={signedIn ? "/dashboard" : "/auth/login"}
          className="text-sm font-bold text-[#f4f1f2]/80 transition-colors hover:text-[#f4f1f2]"
        >
          {signedIn ? "Open the app" : "Sign in"}
        </Link>
      </nav>

      <div className="relative flex flex-1 flex-col justify-center px-6 pb-24 md:px-12">
        {/* Copy is held to the left half so it never crosses into the bright
            part of the field (see the gradient above). */}
        <div className="mx-auto w-full max-w-6xl">
        <div className="flex w-full max-w-[36rem] flex-col items-start gap-8">
          <h1 className="font-heading text-[clamp(2.75rem,8.5vw,5.5rem)] leading-[0.92] font-semibold tracking-[-0.01em] text-balance text-[#f4f1f2] uppercase">
            Nothing stays
            <br />
            lost for long
          </h1>

          <p className="max-w-[46ch] text-lg leading-relaxed text-[#f4f1f2]/75 md:text-xl">
            FindIt Campus matches lost and found reports across the university
            using AI — comparing photographs and written descriptions, so
            getting your things back doesn&apos;t come down to luck.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href={signedIn ? "/items/new?type=lost" : "/auth/sign-up"}
              className="inline-flex h-12 items-center justify-center rounded-lg bg-[#f4f1f2] px-7 text-base font-bold text-[#0b0809] transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#f075a8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0809] focus-visible:outline-none motion-reduce:hover:translate-y-0"
            >
              Report an item
            </Link>
            <Link
              href={signedIn ? "/items" : "/auth/login"}
              className="inline-flex h-12 items-center justify-center rounded-lg border border-[#f4f1f2]/25 px-7 text-base font-bold text-[#f4f1f2] transition-colors hover:border-[#f4f1f2]/60 hover:bg-[#f4f1f2]/5 focus-visible:ring-2 focus-visible:ring-[#f075a8] focus-visible:outline-none"
            >
              Search found items
            </Link>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}

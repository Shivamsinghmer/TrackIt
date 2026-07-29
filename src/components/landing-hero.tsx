"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ChromaticWaves from "@/components/chromatic-waves";
import { Logo } from "@/components/logo";
import { ThemeToggleButton } from "@/components/ui/skiper-ui/skiper26";
import { useTokenColors } from "@/lib/use-token-colors";
import { UserMenu } from "@/components/user-menu";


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

export function LandingHero({
  signedIn,
  email,
}: {
  signedIn: boolean;
  email?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const c = useTokenColors();

  // Ramp runs from the faintest ink to the strongest, so the field reads at
  // either end of the theme. useMemo keeps the array reference stable — the
  // shader rebuilds its palette whenever this changes.
  const wavePalette = useMemo(
    () =>
      c
        ? [c.mutedForeground, c.accentForeground, c.secondaryForeground, c.foreground]
        : null,
    [c]
  );

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-background">
      {/* Decorative generative field. Frozen to a single frame when the
          visitor asks for reduced motion. */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {wavePalette && c && (
          <ChromaticWaves
            cellSize={5}
            paletteBias={-1}
            gamma={3}
            colors={wavePalette}
            bgColor={c.background}
            play={!reducedMotion}
          />
        )}
      </div>

      {/* Scrim: keeps the headline legible over a moving field, and fades the
          hero into the section below. */}
      {/* Art direction, not a flat dim: the copy sits on near-solid ground at
          the left while the field stays fully legible to the right. A uniform
          scrim strong enough for the text would have erased the effect.
          Portrait viewports get a vertical version, since the copy is full-width. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--background)_93%,transparent)_0%,color-mix(in_srgb,var(--background)_88%,transparent)_45%,color-mix(in_srgb,var(--background)_55%,transparent)_100%)] md:bg-[linear-gradient(95deg,color-mix(in_srgb,var(--background)_97%,transparent)_0%,color-mix(in_srgb,var(--background)_95%,transparent)_46%,color-mix(in_srgb,var(--background)_78%,transparent)_62%,color-mix(in_srgb,var(--background)_28%,transparent)_82%,color-mix(in_srgb,var(--background)_10%,transparent)_100%)]"
      />
      {/* Protects the nav row and blends the hero into the section below. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-20 bg-gradient-to-b from-background to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-background"
      />

      <nav className="relative flex items-center justify-between gap-4 px-6 py-5 md:px-12">
        <Link href="/" aria-label="TrackIt Campus — home">
          <Logo className="h-10" />
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href={signedIn ? "/dashboard" : "/auth/login"}
            className="text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
          >
            {signedIn ? "Open the app" : "Sign in"}
          </Link>
          <ThemeToggleButton
            variant="circle"
            start="top-right"
            className="size-8 border border-border bg-primary"
          />
          {signedIn && email && <UserMenu email={email} />}
        </div>
      </nav>

      <div className="relative flex flex-1 flex-col justify-center px-6 pb-16 md:px-12">
        {/* Copy is held to the left half so it never crosses into the exposed
            part of the field (see the gradient above). */}
        <div className="mx-auto w-full max-w-6xl">
          <div className="flex w-full max-w-[36rem] flex-col items-start gap-5">
            <h1 className="font-serif text-[clamp(3rem,8.5vw,5.5rem)] leading-[0.95] font-normal tracking-tight text-balance text-foreground">
              Nothing stays
              <br />
              lost for long
            </h1>

            <p className="max-w-[46ch] text-lg leading-relaxed text-muted-foreground md:text-xl">
              TrackIt Campus matches lost and found reports across the university
              using AI — comparing photographs and written descriptions, so
              getting your things back doesn&apos;t come down to luck.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={signedIn ? "/items/new?type=lost" : "/auth/sign-up"}
                className="inline-flex h-12 items-center justify-center border border-foreground bg-primary px-7 text-base font-medium text-primary-foreground shadow transition-all duration-150 ease-out hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0"
              >
                Report an item
              </Link>
              <Link
                href={signedIn ? "/items" : "/auth/login"}
                className="inline-flex h-12 items-center justify-center border border-foreground bg-card px-7 text-base font-medium text-foreground shadow transition-all duration-150 ease-out hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0"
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

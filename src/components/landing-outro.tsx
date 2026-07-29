"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatedFooter } from "@/components/ui/animated-footer";
import { EyeTracking } from "@/components/ui/eye-tracking";
import { useTokenColors } from "@/lib/use-token-colors";

/**
 * Closing sequence: a plain link bar (AnimatedFooter renders display words and
 * ASCII art only, no navigation), the footer itself, then the eyes as the last
 * beat — literal for a product about looking for things.
 */
export function LandingOutro() {
  const c = useTokenColors();
  const mountRef = useRef<HTMLDivElement>(null);
  const [shouldMountEffects, setShouldMountEffects] = useState(false);

  // Defers the canvas work until the footer is near the viewport, but never
  // makes existence depend on it: an IntersectionObserver callback doesn't run
  // in a non-compositing context (background tab, headless render, print), and
  // a footer that silently never mounts is a worse bug than loading it early.
  // Hence the immediate rect check plus the timeout backstop.
  useEffect(() => {
    if (shouldMountEffects) return;
    const node = mountRef.current;
    if (!node) return;

    const nearViewport = () => {
      const { top } = node.getBoundingClientRect();
      return top < window.innerHeight + 300;
    };
    if (nearViewport()) {
      setShouldMountEffects(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldMountEffects(true);
            observer.disconnect();
            break;
          }
        }
      },
      { root: null, threshold: 0, rootMargin: "300px 0px" }
    );
    observer.observe(node);

    const onScroll = () => {
      if (nearViewport()) setShouldMountEffects(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const backstop = window.setTimeout(() => setShouldMountEffects(true), 2500);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(backstop);
    };
  }, [shouldMountEffects]);

  return (
    <>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-12">
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/auth/sign-up" className="hover:text-foreground">
              Get started
            </Link>
            <Link href="/auth/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/items" className="hover:text-foreground">
              Search reports
            </Link>
            <Link href="/assistant" className="hover:text-foreground">
              Assistant
            </Link>
          </nav>
          <span>Built for the CSJMU Hackathon 2026.</span>
        </div>
      </div>

      <div ref={mountRef} />

      {shouldMountEffects && c && (
        <AnimatedFooter
          headingLines={["TRACKIT", "CAMPUS"]}
          leftImage="/animated-footer/key.svg"
          rightImage="/animated-footer/magnifier.svg"
          background={c.background}
          textColor={c.foreground}
          charColor={c.mutedForeground}
          hoverColor={c.foreground}
          hoverCharColor={c.background}
          cellSize={16}
          fontSize={14}
          columns={64}
        />
      )}

      <div className="flex flex-col items-center gap-4 border-t border-border bg-background px-6 py-16">
        <EyeTracking
          eyeSize={84}
          gap={26}
          irisColor="#4a5a4a"
          irisColorSecondary="#5e7a5e"
          pupilColor="#0a0a0a"
          scleraColor="#f5f3ee"
          variant="realistic"
          idleAnimation={false}
          reactivePupil={false}
        />
        <p className="text-sm tracking-[0.2em] text-muted-foreground uppercase">
          Still looking
        </p>
      </div>
    </>
  );
}

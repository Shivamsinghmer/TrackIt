"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe from "@/components/globe";
import { useTokenColors } from "@/lib/use-token-colors";

// CSJMU Kanpur first — the campus this was built for.
const MARKER_POINTS = [
  { lat: 26.4499, lng: 80.3319 },
  { lat: 28.6139, lng: 77.209 },
  { lat: 19.076, lng: 72.8777 },
  { lat: 12.9716, lng: 77.5946 },
  { lat: 22.5726, lng: 88.3639 },
  { lat: 13.0827, lng: 80.2707 },
];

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

export function GlobeSection() {
  const reducedMotion = usePrefersReducedMotion();
  const c = useTokenColors();
  const mountRef = useRef<HTMLDivElement>(null);
  const [shouldMountGlobe, setShouldMountGlobe] = useState(false);

  // Defers the three.js build until the globe is near the viewport, without
  // making it depend on the observer firing: IntersectionObserver callbacks
  // don't run in a non-compositing context (background tab, headless render,
  // print), and a section that silently never mounts is worse than loading it
  // early. Hence the immediate rect check plus the timeout backstop.
  useEffect(() => {
    if (shouldMountGlobe) return;
    const node = mountRef.current;
    if (!node) return;

    const nearViewport = () =>
      node.getBoundingClientRect().top < window.innerHeight + 200;
    if (nearViewport()) {
      setShouldMountGlobe(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldMountGlobe(true);
            observer.disconnect();
            break;
          }
        }
      },
      { root: null, threshold: 0.1, rootMargin: "200px 0px" }
    );
    observer.observe(node);

    const onScroll = () => {
      if (nearViewport()) setShouldMountGlobe(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const backstop = window.setTimeout(() => setShouldMountGlobe(true), 2500);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(backstop);
    };
  }, [shouldMountGlobe]);

  // Globe lists `dots` and `markerConfig` in its effect deps and rebuilds the
  // whole three.js scene when either changes identity. useMemo keeps them
  // stable across renders so that only happens on an actual theme change.
  const dots = useMemo(
    () => (c ? { color: c.accentForeground, size: 4, density: 7, allDots: false } : null),
    [c]
  );
  const markerConfig = useMemo(
    () => (c ? { markers: MARKER_POINTS, color: c.foreground, size: 55 } : null),
    [c]
  );

  return (
    <section className="border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-24 md:grid-cols-2 md:px-12 md:py-28">
        <div className="flex flex-col gap-5">
          <h2 className="font-serif text-[clamp(1.75rem,4.5vw,3rem)] leading-[1.05] font-normal tracking-tight text-balance">
            Built for one campus.
            <br />
            <span className="text-accent-foreground">Ready for any.</span>
          </h2>
          <p className="max-w-[46ch] leading-relaxed text-muted-foreground">
            Nothing in TrackIt is specific to a single university. The matching
            model, the verification flow and the reporting rules travel — point
            it at another campus and it works the same way on day one.
          </p>
          <p className="text-sm text-muted-foreground">
            Marked: CSJMU Kanpur, where this was built.
          </p>
        </div>

        <div
          ref={mountRef}
          className="relative mx-auto aspect-square w-full max-w-[26rem]"
          aria-hidden
        >
          {shouldMountGlobe && dots && markerConfig && c && (
            <Globe
              dots={dots}
              markerConfig={markerConfig}
              speed={reducedMotion ? 0 : 1}
              direction="left"
              scale={8}
              initialLatitude={18}
              initialLongitude={-80}
              oceanColor={c.background}
              outlineColor={c.foreground}
              showOutline 
              outlineWidth={2}
              graticuleColor={c.muted}
              showGrid
              stopOnHover
            />
          )}
        </div>
      </div>
    </section>
  );
}

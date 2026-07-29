"use client";

import { useEffect, useState } from "react";
import Globe from "@/components/globe";

// Declared at module scope on purpose. Globe's effect lists `dots` and
// `markerConfig` in its dependency array, so inline object literals would be a
// new reference on every render and rebuild the entire three.js scene each time.
const DOTS = {
  color: "#ca5a89",
  size: 4,
  density: 7,
  allDots: false,
};

const MARKERS = {
  // CSJMU Kanpur first — the campus this was built for.
  markers: [
    { lat: 26.4499, lng: 80.3319 },
    { lat: 28.6139, lng: 77.209 },
    { lat: 19.076, lng: 72.8777 },
    { lat: 12.9716, lng: 77.5946 },
    { lat: 22.5726, lng: 88.3639 },
    { lat: 13.0827, lng: 80.2707 },
  ],
  color: "#f075a8",
  size: 55,
};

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

  return (
    <section className="border-t border-[#f4f1f2]/10">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-24 md:grid-cols-2 md:px-12 md:py-28">
        <div className="flex flex-col gap-5">
          <h2 className="font-heading text-[clamp(1.75rem,4.5vw,3rem)] leading-[1.05] font-semibold text-balance uppercase">
            Built for one campus.
            <br />
            <span className="text-[#ca5a89]">Ready for any.</span>
          </h2>
          <p className="max-w-[46ch] leading-relaxed text-[#f4f1f2]/70">
            Nothing in FindIt is specific to a single university. The matching
            model, the verification flow and the reporting rules travel — point
            it at another campus and it works the same way on day one.
          </p>
          <p className="text-sm text-[#f4f1f2]/45">
            Marked: CSJMU Kanpur, where this was built.
          </p>
        </div>

        <div
          className="relative mx-auto aspect-square w-full max-w-[26rem]"
          aria-hidden
        >
          <Globe
            dots={DOTS}
            markerConfig={MARKERS}
            speed={reducedMotion ? 0 : 1}
            direction="left"
            scale={8}
            initialLatitude={18}
            initialLongitude={-80}
            oceanColor="#0b0809"
            outlineColor="#7a204a"
            showOutline
            graticuleColor="rgba(244,241,242,0.05)"
            showGrid
            stopOnHover
          />
        </div>
      </div>
    </section>
  );
}

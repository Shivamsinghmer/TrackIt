"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/**
 * The WebGL/canvas components (Chromatic Waves, Globe, AnimatedFooter) parse
 * hex/rgb strings and cannot read CSS custom properties. Hardcoding their
 * palettes meant the landing page kept its light colours after a theme toggle.
 *
 * This reads the resolved token values straight off :root and re-reads them
 * whenever the theme flips, so globals.css stays the single source of truth.
 *
 * Values are null on the very first render (no DOM during SSR); callers should
 * hold off on painting until they arrive.
 */
export type TokenColors = {
  background: string;
  foreground: string;
  card: string;
  muted: string;
  mutedForeground: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
};

const TOKENS: Record<keyof TokenColors, string> = {
  background: "--background",
  foreground: "--foreground",
  card: "--card",
  muted: "--muted",
  mutedForeground: "--muted-foreground",
  secondaryForeground: "--secondary-foreground",
  accent: "--accent",
  accentForeground: "--accent-foreground",
};

export function useTokenColors(): TokenColors | null {
  const { resolvedTheme } = useTheme();
  const [colors, setColors] = useState<TokenColors | null>(null);

  useEffect(() => {
    const cs = getComputedStyle(document.documentElement);
    const next = {} as TokenColors;
    for (const [key, prop] of Object.entries(TOKENS)) {
      next[key as keyof TokenColors] = cs.getPropertyValue(prop).trim();
    }
    setColors(next);
  }, [resolvedTheme]);

  return colors;
}

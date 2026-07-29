# Design

## Mood

Campus administrative trust — the deep oxblood-maroon of an official ID card or university seal. Grounded and quietly authoritative, not alarm-red or DTC-pink. The interface should feel like competent infrastructure a stressed student can rely on, not a product performing personality.

## Color Strategy

**Restrained.** Neutral surfaces carry the interface; maroon is reserved for primary actions, the brand mark, and the current-selection/focus state. Teal is the second brand color, used only for status semantics (matched / in-progress). Nothing decorative gets color.

## Palette (OKLCH)

```css
:root {
  /* brand */
  --primary: oklch(0.40 0.13 356);          /* oxblood maroon — primary actions, brand mark */
  --primary-foreground: oklch(0.98 0.005 356);
  --accent: oklch(0.55 0.12 200);           /* muted teal — match/status semantics only */
  --accent-foreground: oklch(0.98 0.01 200);

  /* neutrals */
  --background: oklch(1 0 0);               /* pure white */
  --foreground: oklch(0.18 0.008 356);      /* near-black, faint warm tint tied to brand hue */
  --card: oklch(1 0 0);
  --card-foreground: var(--foreground);
  --surface: oklch(0.97 0.004 356);         /* bg pulled toward ink — panels, secondary nav */
  --muted: oklch(0.97 0.004 356);
  --muted-foreground: oklch(0.46 0.006 356);
  --border: oklch(0.91 0.004 356);
  --input: oklch(0.91 0.004 356);
  --ring: oklch(0.40 0.13 356 / 0.5);

  /* semantic status (distinct from brand hues, don't reuse primary/accent) */
  --success: oklch(0.60 0.15 145);          /* returned/recovered */
  --warning: oklch(0.62 0.17 70);           /* pending claim */
  --destructive: oklch(0.577 0.245 27.325); /* rejected/error — Tailwind red, deliberately apart from maroon primary */
  --destructive-foreground: oklch(0.98 0 0);
}

.dark {
  --primary: oklch(0.62 0.15 356);
  --primary-foreground: oklch(0.14 0.01 356);
  --accent: oklch(0.68 0.11 200);
  --accent-foreground: oklch(0.14 0.01 200);

  --background: oklch(0.14 0.006 356);
  --foreground: oklch(0.96 0.004 356);
  --card: oklch(0.18 0.007 356);
  --card-foreground: var(--foreground);
  --surface: oklch(0.20 0.007 356);
  --muted: oklch(0.22 0.007 356);
  --muted-foreground: oklch(0.66 0.006 356);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.62 0.15 356 / 0.5);

  --success: oklch(0.68 0.15 145);
  --warning: oklch(0.78 0.15 80);
  --destructive: oklch(0.70 0.19 22);
  --destructive-foreground: oklch(0.98 0 0);
}
```

Text-on-fill rule: white/near-white text on primary, accent, success, warning (all mid-luminance & saturated) and on destructive. Dark ink only on pure-neutral/pale fills (surface, muted, card).

## Typography

Two families, paired on a real contrast axis (condensed display vs. humanist text), both wired via `next/font/google`:

- **Oswald** (`--font-heading`, variable 200–700) — condensed gothic in the transit/signage lineage. Display and headings, usually uppercase. Carries the landing page's voice.
- **PT Sans** (`--font-sans`, 400/700 + italics) — humanist workhorse. All body copy, forms, labels, UI text.

Rules:
- App surfaces (product register): fixed rem scale, ratio ~1.15–1.2. Oswald reserved for section headers; never for form labels or data.
- Landing page (brand register): fluid `clamp()`, ratio ≥1.25, display max ≤6rem. Oswald uppercase, `leading` ~0.92–1.05, letter-spacing ≥ -0.02em (it's already condensed; don't tighten further).
- Body line length capped 65–75ch for prose.
- No mono in UI — `--font-mono` falls back to the system stack and is only for IDs/codes if ever needed.

Note: `--font-sans` was previously self-referential (`var(--font-sans)`) and resolved to nothing, so the whole app silently rendered in the browser's serif fallback. Both tokens now point at real `next/font` variables.

## Surfaces

Two distinct worlds, deliberately:

- **Landing page (`/`, brand register)** — near-black `#0b0809`, drenched in a generative WebGL field (Chromatic Waves) tinted with the brand maroon→rose ramp. Aesthetic lane: campus signage meets generative field. Oswald uppercase carries it. Public route.
- **App (`/dashboard` and inward, product register)** — the light, restrained token system below. Everything behind auth.

The dark→light transition on sign-in is intentional: marketing and tool are different jobs.

## Layout

- Auth screens: split panel (brand/context left or top, form right) instead of a lone centered card floating on blank white — gives the maroon brand mark real presence without becoming a marketing page.
- App shell (post-login): top bar with wordmark + primary nav, content max-width for readability, no sidebar until there's enough surface area (reports list, matches, analytics) to need one.
- Responsive: stack the split auth panel vertically under ~768px.

## Components

- shadcn/ui as the component vocabulary (button, input, label, card already installed). Extend, don't replace.
- Status pills (item open / matched / claimed / returned) use the semantic colors above — this is the one place saturated color is expected throughout the product.
- Every interactive control needs default/hover/focus/active/disabled states defined via the token set above — no ad hoc colors per component.

## Motion

- 150–250ms transitions on interactive state changes only (hover, focus-visible, form submit pending).
- No orchestrated page-load choreography — this is a task tool, it should just be ready.
- Respect `prefers-reduced-motion`.

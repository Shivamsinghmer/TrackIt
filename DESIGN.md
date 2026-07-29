# Design

## Theme

A single theme across every surface — landing page and app alike. Warm paper ground, near-black ink, sage as the only chromatic accent, hard offset shadows, near-zero radius. Editorial-utilitarian rather than glossy.

The canonical source is `:root` / `.dark` in [src/app/globals.css](src/app/globals.css). **Use the token classes** (`bg-background`, `text-muted-foreground`, `border-border`, `bg-accent`, `shadow`, …). Do not introduce raw hex in components.

### Palette (light)

| Role | Value | Use |
|---|---|---|
| `background` | `#f5f3ee` | Page ground |
| `foreground` | `#1a1a17` | Body ink |
| `card` / `popover` | `#faf9f6` | Raised panels |
| `secondary` / `muted` | `#f0ede5` | Section bands, inset previews |
| `muted-foreground` | `#6f6b62` | Secondary text — measured 4.79:1 on paper, passes AA |
| `accent` / `accent-foreground` | `#e5eae2` / `#4a5a4a` | Sage. Status pills, match badges, the one accent |
| `destructive` | `#7f1d1d` | Lost-item badge, errors |
| `primary` | `#1a1a17` | Primary buttons, filled surfaces |

A `.dark` block exists in globals.css but nothing toggles the `.dark` class yet — those tokens are currently unused.

### Semantics

There are no `success` / `warning` tokens in this theme, and none were invented. Item status maps onto the existing palette: **lost → `destructive`**, **found / matched → `accent`**. Neutral states use `muted` / `secondary`.

### Shape and depth

- `--radius: 0.025rem` — effectively square. Do not add `rounded-lg` expecting curves.
- Hard offset shadows (`5px 5px 0px`) via `shadow-*`. Buttons translate `+3px` on hover into their own shadow; `motion-reduce` cancels it.

## Typography

Two families, both via `next/font` (self-hosted, no layout shift):

- **Instrument Serif** (`font-serif`, 400 only) — display headings, sentence case. Single weight, so never `font-bold` on it; size and measure carry the hierarchy.
- **Inter** (`font-sans`) — body, UI, labels, data, small uppercase eyebrow-style labels.

Rules:
- Landing (brand register): fluid `clamp()`, display max ≤5.5rem, `tracking-tight`.
- App (product register): fixed rem scale, ratio ~1.15–1.2.
- Prose capped 65–75ch.
- `--tracking-normal: -0.01em` is applied on `body`.

## Surfaces

One theme, two registers:

- **Landing (`/`)** — public. Paper ground with a generative WebGL field (Chromatic Waves) in an ink ramp, a three.js globe, ASCII footer, and eye-tracking outro.
- **App (`/dashboard` inward)** — behind auth. Same tokens, quieter: no generative art, dense forms and lists.

## WebGL colour caveat

The Chromatic Waves shader, the Globe, and AnimatedFooter parse **hex/rgb only** — they cannot read CSS custom properties. Their palettes are literal hex mirroring the tokens, in:

- [`landing-hero.tsx`](src/components/landing-hero.tsx) → `WAVE_PALETTE`, `PAPER`
- [`globe-section.tsx`](src/components/globe-section.tsx) → `DOTS`, `MARKERS`, ocean/outline/graticule
- [`landing-outro.tsx`](src/components/landing-outro.tsx) → footer + eye colours

**If the theme changes, these must be updated by hand.** They are the only sanctioned hex in the codebase.

## Motion

- 150–250ms on interactive state changes.
- `prefers-reduced-motion` freezes the wave field and the globe, and cancels button translate. Non-negotiable.

---
name: "Better Resource Monitor — Telemetry Spec Sheet"
description: "Dark anodized-slate monospace hardware specification sheet with a 60/30/10 palette, signal-orange brand actions, 12-column hairline grid, and tactile native disclosures."
colors:
  ground: "#121618"
  surface: "#1b2124"
  brand: "#d14715"
  onBrand: "#ffffff"
  text: "#ffffff"
typography:
  mono: "ui-monospace, 'Cascadia Code', 'Source Code Pro', menlo, monospace"
  display: "clamp(2.35rem, 5.4vw, 4.35rem)"
  section: "clamp(1.35rem, 2.3vw, 1.78rem)"
  subheading: "clamp(1.04rem, 1.35vw, 1.18rem)"
  lead: "clamp(1.06rem, 1.45vw, 1.24rem)"
  body: "0.96875rem"
  small: "0.875rem"
  caption: "0.8rem"
spacing:
  base: "4px"
  scale: [4, 8, 12, 16, 24, 32, 48, 64, 88]
radius:
  none: "0px"
breakpoints:
  sm: "640px"
  md: "820px"
  lg: "960px"
  xl: "1240px"
---

# Website Design — Telemetry Spec Sheet

> Source of truth for all CSS custom properties, typography tokens, grid tracks, and interactive states: [`Layout.astro`](www/src/layouts/Layout.astro). Reuse its variables and shared classes rather than duplicating values into page styles.

## 1. Visual Theme & Atmosphere

Better Resource Monitor is a dark, square, pure-monospace **Telemetry Spec Sheet**. Every screen feels like a precision macOS hardware utility sheet: cool anodized-slate steel surfaces framed by hairline `1px` rules, crisp `tabular-nums` benchmarks, zero decorative gloss, and a single signal-orange accent (`#d14715`) derived directly from the app's tray alert state (`ALERT_COLOR` in [`tray_render.rs`](src-tauri/src/tray_render.rs)) and harmonized with [`icon.png`](www/public/icon.png) and [`renderer.ts`](www/src/lib/renderer.ts) (`#121618` / `#1b2124` / `#d14715` / `#ffffff`).

---

## 2. Color Palette & Roles (60 / 30 / 10 System)

All colors live as CSS custom properties in `:root` inside [`Layout.astro`](www/src/layouts/Layout.astro). Never hardcode hex literals outside `:root`.

| Token | Value | 60/30/10 Role | Contrast / Pair | Use For | Never Use For |
| --- | --- | --- | --- | --- | --- |
| `--c-bg` | `#121618` | 60% Dominant | — | Document canvas, tables, FAQ rows | Warm brown tints or `#000` canvas wash |
| `--c-surface` | `#1b2124` | 30% Secondary | — | Persistent `.site-topbar` (`y = 0`), `.site-footer`, `<pre>` code blocks, table col 2, `.copy-button`, `.comparison-card`, `.content-panel`, normal-state tray GIF | Primary link backgrounds |
| `--c-surface-alt` | `color-mix(in srgb, var(--c-surface) 90%, var(--c-text) 10%)` | 30% Derived | — | Subtle hover highlight on table rows, col 2 header, copy button, comparison cards | Full-page canvas |
| `--c-border` | `color-mix(in srgb, var(--c-text) 16%, var(--c-bg))` | 30% Derived | — | Subtle horizontal table row hairlines and scrollbar thumb | Section borders, cards, FAQ dividers |
| `--c-brand` | `#d14715` | 10% Accent | `4.54:1` w/ `--c-on-brand` | Text link fill, `:focus-visible` outline, square list markers, FAQ caret | Large full-bleed background washes |
| `--c-on-brand` | `#ffffff` | 10% Accent Ink | `4.54:1` on `--c-brand` | Text & icons on `--c-brand` fills, `::selection` text | Body text on dark slate |
| `--c-text` | `#ffffff` | Ink | `17.9:1` on `--c-bg` | Headings, strong values, panel foregrounds, code text | Disabled elements |
| `--c-text-dim` | `color-mix(in srgb, var(--c-text) 74%, var(--c-bg))` | Ink | — | Body prose, FAQ answers, secondary descriptions | Display headlines |
| `--c-text-muted` | `color-mix(in srgb, var(--c-text) 52%, var(--c-bg))` | Ink | — | Footnotes, secondary captions, code comments/punctuation | Interactive buttons |

### Syntax Highlighting (`--astro-code-*`)

`www/astro.config.mjs` uses Shiki's `'css-variables'` theme so rendered HTML contains zero inline hex literals. Declare `--astro-code-foreground: var(--c-text)`, `--astro-code-background: var(--c-surface)`, `--astro-code-token-keyword: color-mix(in srgb, var(--c-brand) 68%, var(--c-text))`, `--astro-code-token-string: var(--c-text)`, `--astro-code-token-comment: var(--c-text-muted)`, and `--astro-code-token-punctuation: var(--c-text-muted)` inside `:root` so `<pre class="astro-code">` code blocks sit visibly on `#1b2124` over the `#121618` ground with strictly the 3 palette colors + white.

---

## 3. Typography Rules

- **Single typeface**: System monospace stack (`--font-mono`) only; never load or introduce secondary sans/serif fonts.
- **Numeric & wrapping discipline**: Apply `font-variant-numeric: tabular-nums` on tables and counters. Set `text-wrap: balance; overflow-wrap: break-word; min-inline-size: 0;` on all headings (`h1`–`h6`).
- **Sentence-case labels**: Keep table headers (`thead th`), panel headers, navigation links, and control buttons in **sentence case with `letter-spacing: 0`** — never use tracked uppercase micro-labels or inert ordinal eyebrows above headings.

| Role | Token / Selector | Size | Weight | Line Height | Tracking | Measure |
| --- | --- | --- | --- | --- | --- | --- |
| Display (`h1`) | `--fs-2xl` | `clamp(1.6rem, 0.85rem + 3vw, 3.6rem)` (`cqi` in `.hero-primary`) | `700` | `1.02` | `-0.04em` | 2-line hero |
| Section (`h2`) | `--fs-lg` | `clamp(1.35rem, 2.3vw, 1.78rem)` | `700` | `1.15` | `-0.025em` | Balanced |
| Subheading (`h3`) | `--fs-md` | `clamp(1.04rem, 1.35vw, 1.18rem)` | `700` | `1.2` | `-0.015em` | Balanced |
| Lead | `--fs-lead` | `clamp(1.06rem, 1.45vw, 1.24rem)` | `400` / `700` | `1.5` | `0` | `52ch`–`68ch` |
| Body | `--fs-base` | `0.96875rem` (`1rem` `>= 960px`) | `400` | `1.65` | `0` | `45ch`–`68ch` |
| Small / Table / Nav | `--fs-sm` | `0.875rem` | `400` / `600` | `1.45` | `0` | — |
| Caption / Footnote | `--fs-xs` | `0.8rem` | `400` | `1.5` | `0` | — |

---

## 4. Component Stylings

Every interactive control must explicitly support default, `:hover`, `:active`, `:focus-visible`, and `:disabled` / `[aria-disabled="true"]` states.

- **Text Links (`a:not(:has(img)):not(.comparison-card)`)**:
  - **Default**: `background-color: var(--c-brand); color: var(--c-on-brand); text-decoration: none; border: 0; padding: 0.06em 0.42em; font-size: 0.92em; line-height: 1.2; border-radius: 0px;` (single visual source of truth across prose links, comparison quicklinks, subpage home links, and footer links; coarse-pointer hit-target expansion uses an invisible `::after` pseudo-element rather than enlarging the orange fill)
  - **Hover** (`@media (hover: hover) and (pointer: fine)`): `transform: translateY(-1px);` (no color swap).
  - **Active**: `transform: scale(0.97);`
  - **Focus-visible**: Instant `4px solid var(--c-brand)` outline with `2px` offset.
  - **Disabled (`[aria-disabled="true"]`)**: `opacity: 0.55; cursor: not-allowed; pointer-events: none;`
  - **Current (`[aria-current="page"]`)**: Inner `1px solid var(--c-on-brand)` inset ring (`outline-offset: -3px`).
- **Download Badges (`a:has(img)` + [`generate-badges.mjs`](www/generate-badges.mjs))**:
  - **Generated WebP badges (`270×65` ratio / `1080×260`)**: Square `0px` corners with zero borders — App Store primary badge in `#d14715` Signal Orange (`#ffffff` ink) and GitHub Releases secondary badges in `#1b2124` Anodized Slate (`#ffffff` ink / `#c1c5c7` subtext).
  - **Default**: Transparent `<a>` wrapper, `0` padding, no shadow (`box-shadow: none`).
  - **Hover / Active**: `translateY(-2px)` on fine-pointer hover; `scale(0.98)` on `:active`.
- **OG & App Store Marketing Images ([`[id].png.ts`](www/src/pages/images/%5Bid%5D.png.ts) + [`social-preview.png`](www/public/social-preview.png))**:
  - Uses the exact borderless `#121618` ground and `#1b2124` persistent topbar tray specimen strip (`better-resource-monitor-alert.png` on OG `1200×630`; stacked `better-resource-monitor-storage.png` on App Store `2880×1800`) paired with the rounded `icon.png` brand lockup, left-aligned monospace headline, and Signal Orange square footer markers (no gridlines, no rounded frames, no uppercase banners).
- **Content Panels (`.content-panel`)**:
  - Clean tonal blocks (`background: var(--c-surface); color: var(--c-text); border: 0;`, square `0px` corners) relying on subtle tonal surface contrast (`#1b2124` over `#121618`) with **zero borders**. Never nest boxes over boxes.
- **Unordered Lists (`ul > li::before`)**:
  - Uses a crisp square marker token (`--icon-bullet`, `--icon-bullet-size: 0.42em`, `--icon-style-color: var(--c-brand)`), vertically centered via `inset-block-start: calc(0.5lh - var(--icon-bullet-size) / 2)` — intentionally distinct from FAQ chevron toggles (`--icon-chevron`).
- **Web & Favicon Icons (`www/public/icon.png`, `favicon*`, `apple-touch-icon.png`, `web-app-manifest-*.png`)**:
  - Generated from `src-tauri/icons/icon.png` by `www/generate-demo.mjs` with the red LEDs recolored cleanly to Signal Orange (`#d14715`) and masked with macOS rounded corners (`rx = 22.5%`). `src-tauri/icons/icon.png` remains unmasked for native Tauri/App Store builds.
- **Persistent macOS Topbar Live Preview (`header.site-topbar` + `.tray-specimen`)**:
  - Full-width borderless non-interactive `#1b2124` bar rendered across every page via [`Layout.astro`](www/src/layouts/Layout.astro) (`view-transition-name: site-topbar`) centering the unboxed `1039×43` live animated menu bar GIF (`better-resource-monitor.gif`, rendered with `--bg #1b2124` so normal frames sit seamlessly inside `#1b2124` and `#D14715` alert frames illuminate cleanly) inside `<picture>` with automatic `prefers-reduced-motion: reduce` fallback to `better-resource-monitor-storage.png` and high-priority preload on `prefers-reduced-motion: no-preference`.
- **Compact Subpage Brand Lockup (`a.brand-lockup-link`)**:
  - Rendered across all non-home pages directly inside `.page-frame` above `<main>` with `--band-gap` top and bottom spacing matching the homepage hero rail (`padding-block-start: var(--band-gap)` + `.spec-sheet` `padding-block: var(--band-gap)`). Displays the `44×44` Signal Orange icon (responsive sizes with content hashes in the URLs), localized app title, and localized tagline (`<span>` semantics so each subpage preserves a single `<h1>`), transparently inheriting `a:has(img)` styling with compositor-only hover/active micro-interactions (`scale(1.04)` icon, `scaleX(1)` Signal Orange underline reveal, subtle tagline brightening, and `scale(0.97)` press feedback) and shared cross-document morph targets (`brand-mark`, `brand-title`, `brand-tagline`).
- **Comparison Tables (`.table-scroll`)**:
  - Horizontally scrollable `role="region"` (`tabindex="0"`), `border-collapse: separate; border-spacing: 0`, borderless container with subtle horizontal row hairlines only (`0` vertical dividers, `0` bottom border on last row), and outer columns flush (`padding-inline-start: 0` on first column, `padding-inline-end: 0` on last column) so every metric label sits cleanly on the left rail.
  - Column 2 (`Better Resource Monitor`) uses `--c-surface-alt` header fill and `--c-surface` body cell fill (`--c-surface-alt` on row hover), keeping the entire palette strictly 3 colors + white.
- **Code Workbench & Copy Button (`.code-panel` + `.copy-button`)**:
  - Unboxed `.code-panel` with a flush `--c-surface` `<pre>` directly beneath a borderless title/copy bar.
  - `.copy-button` is a single CSS-Grid-stacked morphing button (`display: inline-grid; white-space: nowrap; min-block-size: 32px; min-inline-size: 44px; border: 0; background: var(--c-surface); color: var(--c-text);`) that reserves the widest of its idle, copied, and short failure states upfront so state changes cause `0px` layout shift. Uses Emil Kowalski's interruptible `scale(0.92) + filter: blur(2px)` `180ms` `--ease-out` crossfade (`transform: scale(0.97)` on `:active`, opacity-only fallback under `prefers-reduced-motion: reduce`), hover gated to `@media (hover: hover) and (pointer: fine)` on idle state, Invoker Command (`command="--copy"`), and a `.sr-only[role="status"]` live region.
- **Native FAQ Disclosures (`.faq-disclosure`)**:
  - Non-exclusive `<details>` / `<summary>` aligned flush to the 12-column rail (`padding: var(--space-3) 0` on `<summary>`, `background: transparent` closed and `[open]`, `0` borders everywhere, fine-pointer hover nudges closed chevron `2px` via `transform` without tinting text away from white, first item `open` by default, zero headings inside `<summary>`).
- **Comparison Index Cards (`.comparison-card`)**:
  - Borderless `--c-surface` cards (`--c-surface-alt` and `-2px` lift on fine-pointer hover) using internal `grid-template-rows: subgrid` alignment across asymmetric 3-column desktop tracks (`1.18fr 1fr 1fr`).

---

## 5. Layout Principles

- **Layout Sheet**: Centered `1039px` content rail (`--content-max-width: 1039px`, `--max-width: calc(var(--content-max-width) + var(--sheet-pad-x) * 2)`) on clean `#121618` ground matching the `1039×43` topbar GIF width on large viewports, with **zero** band divider borders, outer grid lines, custom per-section containers, or artificial `ch` width caps — all content sections span the full `1039px` inner sheet width.
- **Overflow Prevention**: `overflow-x: clip` on both `html` and `body`; never `overflow-x: hidden` and never `100vw`. Grid tracks use `minmax(0, 1fr)`.
- **Spacing Scale**: `4px` base unit (`4, 8, 12, 16, 24, 32, 48, 64, 88px`). `.spec-sheet` enforces a uniform global `--band-gap: clamp(48px, 6vw, 64px)` flex column gap and vertical outer padding across every page (`48px` mobile → `64px` desktop) with `0` horizontal section border lines or per-band padding overrides.
- **Cross-Document View Transitions**: Global `@view-transition { navigation: auto; }` scoped inside `@media (prefers-reduced-motion: no-preference)` + `<link rel="expect" href="#page-top" blocking="render">` + directional `pagereveal` types (`forward`, `backward`, and `brand-morph` on home ↔ subpage navigations) across persistent `view-transition-name: site-topbar`, `brand-mark`, `brand-title`, `brand-tagline`, `page-content`, and `site-footer`.
- **Home Page Section Cadence** (preserving 100% of localized README & FAQ copy):
  1. **Persistent macOS Topbar (`header.site-topbar`)**: Full-width `#1b2124` bar at `y = 0` rendered across every page via [`Layout.astro`](www/src/layouts/Layout.astro) holding the unboxed `1039×43` live menu bar GIF (`<picture>` reduced-motion fallback) — matching line 1 of all 5 root `README*.md` files.
  2. **Hero Stage**: Full-width title/icon lockup (`.hero-brand` with Signal Orange rounded `icon.png` sized `calc(1lh + 1cap)` flush against `<h1>` + full-width tagline) beside right-aligned download badges, with `.hero-star-note` placed directly below the tagline on desktop (`>= 960px`) via CSS Grid `display: contents` on `.hero-actions` and below the download badges on mobile (`< 960px`).
  3. **Built for everyday monitoring**: Full-width global `<h2>` (`margin-block-end: var(--space-5)`), `.lead-copy`, and body prose.
  4. **Comparison & Proof Matrix**: Full-width comparison table with sticky headers, centered values, and flush outer columns + footnote caption.
  5. **Installation Workbench**: Full-width intro prose above stacked full-width `.code-panel` blocks (`Homebrew` and `Build from Source`) with zero-layout-shift copy buttons.
  6. **Common Questions FAQ**: Unified **2-column** flush `<details>` disclosure grid.
  7. **Credits & Footer**: Full-width square-bullet Credits list flowing into the matching `#1b2124` footer with site links, resources and same-page language links.

---

## 6. Depth & Elevation

Depth comes strictly from **tonal surface lightness steps and whitespace** — never borders between bands, FAQ underlines, nested panel frames, drop shadows, glassmorphism, or blur filters. Only data table rows retain subtle horizontal hairlines.

1. **Level 1 — Document Ground (`#121618`)**: Viewport background, comparison tables, FAQ disclosure rows (closed and `[open]`), compatibility prose, and credits.
2. **Level 2 — Quiet Tonal Surfaces (`#1b2124`)**: Persistent `header.site-topbar` at `y = 0`, `.site-footer`, `<pre class="astro-code">` code blocks (`--astro-code-background: var(--c-surface)`), featured table column, `.copy-button`, and `.comparison-card`.
3. **Level 3 — Signal Orange Accent (`#d14715` / `#ffffff`)**: Brand-filled text links, square list markers, FAQ disclosure chevrons, code keywords, and `4px` focus ring.

---

## 7. Do's and Don'ts

- **DO** source every color, spacing, radius, and transition token from [`Layout.astro`](www/src/layouts/Layout.astro) `:root`.
- **DO** preserve brand-filled (`#d14715`) white-text (`#ffffff`) styling on all text links, keeping `a:has(img)` badges transparent without shadows.
- **DO** keep tables horizontally scrollable on small screens (`role="region"`, `tabindex="0"`).
- **DO** gate hover motion behind `@media (hover: hover) and (pointer: fine)` and collapse motion under `prefers-reduced-motion`.
- **DO NOT** reintroduce warm brown neutrals (`#18120f`, `#211914`, `#4a382e`), secondary accent colors, extra typefaces, rounded corners (`border-radius > 0`), glass effects, or drop shadows.
- **DO NOT** use tracked uppercase labels, inert section eyebrow tags, thick side stripes (`border-inline-start: 3px/4px`), nested bordered boxes inside cards, `transition: all`, or `100vw`.
- **DO NOT** add skip-to-content links unless persistent chrome is added before `<main>`.

---

## 8. Responsive Behavior

| Breakpoint | Grid Columns | Key Reflow Rules |
| --- | --- | --- |
| `< 640px` (Mobile) | `1` | Single-column stacking; wrapping `.footer-links` rows; invisible `::after` coarse-pointer hit-target expansion on text links (`44px` minimum on copy and `<summary>` controls); `.table-scroll` scrolls horizontally with all columns moving together below 46rem |
| `640px–819px` | Full width | Full-width single-column flow for hero, overview, installation, credits, and comparison table |
| `820px–959px` | Full width + 2/3-col subgrids | FAQ disclosures switch to 2 columns; `/comparison/` index switches to asymmetric 3-column `subgrid` (`1.18fr 1fr 1fr`) |
| `>= 960px` | Full width + Hero `1fr 264px` | Hero stage locks badges column to `264px` with `.hero-star-note` repositioned left-aligned below `.hero-tagline` via `display: contents`, while `.hero-primary` uses container-query `cqi` scaling (`<= 2.25x` zoom ratio) to hold a 2-line hero title beside `calc(1lh + 1cap)` icon; all content sections span up to `1039px` |
| `>= 1103px` (`1280×800` – `1920×1080`) | `1039px` inner sheet | `.container.spec-sheet` inner content locks at `1039px` centered directly beneath the `1039×43` topbar GIF |

---

## 9. Agent Prompt Guide

When editing or extending any page or component in `www/`:
- Anchor every color and spacing value to `:root` variables in [`Layout.astro`](www/src/layouts/Layout.astro) (`--c-bg: #121618`, `--c-surface: #1b2124`, `--c-brand: #d14715`, `--c-text: #ffffff`, plus derived `color-mix()` intermediates).
- Maintain `0px` square geometry, `1px` hairline borders, pure monospace typography, and sentence-case untracked labels.
- Keep [`astro.config.mjs`](www/astro.config.mjs) on `shikiConfig: { theme: 'css-variables' }` so syntax highlighting uses tokens rather than inline hex colors.
- Keep [`site.webmanifest`](www/public/site.webmanifest) (`#121618`) and [`renderer.ts`](www/src/lib/renderer.ts) (`#121618` / `#1b2124` / `#d14715` / `#ffffff`) aligned with the cool Anodized Slate + Signal Orange system.
- Verify changes against `pnpm --filter www check`, `node scripts/check-locale-parity.mjs`, `pnpm build:www`, `pnpm dlx knip`, and Hallmark `sloplint.mjs`.

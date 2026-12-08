---
name: "Better Resource Monitor — Telemetry Spec Sheet"
description: "Dark anodized-slate monospace hardware specification sheet with a 60/30/10 palette, signal-orange brand actions, 12-column hairline grid, and tactile native disclosures."
colors:
  menubar: "#0b0e10"
  ground: "#121618"
  surface: "#1b2124"
  surfaceAlt: "#232b2f"
  border: "#38444a"
  brand: "#d14715"
  onBrand: "#ffffff"
  text: "#f0f4f6"
  textDim: "#b6c3ca"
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

Better Resource Monitor is a dark, square, pure-monospace **Telemetry Spec Sheet**. Every screen feels like a precision macOS hardware utility sheet: cool anodized-slate steel surfaces framed by hairline `1px` rules, crisp `tabular-nums` benchmarks, zero decorative gloss, and a single signal-orange accent (`#d14715`) derived directly from the app's tray alert state (`ALERT_COLOR` in [`tray_render.rs`](src-tauri/src/tray_render.rs)) and harmonized with [`icon.png`](www/public/icon.png) and [`renderer.ts`](www/src/lib/renderer.ts) (`#101214` / `#D14715` / `#F8FAFC`).

---

## 2. Color Palette & Roles (60 / 30 / 10 System)

All colors live as CSS custom properties in `:root` inside [`Layout.astro`](www/src/layouts/Layout.astro). Never hardcode hex literals outside `:root`.

| Token | Value | 60/30/10 Role | Contrast / Pair | Use For | Never Use For |
| --- | --- | --- | --- | --- | --- |
| `--c-menubar` | `#0b0e10` | Surface Dark | — | Full-width topbar live menu bar strip (`y = 0`), footer bookend, and normal-state tray GIF background | Text-heavy cards |
| `--c-bg` | `#121618` | 60% Dominant | — | Document canvas, tables, FAQ closed rows | Warm brown tints or `#000` absolute black |
| `--c-surface` | `#1b2124` | 30% Secondary | — | Level-1 panels, table base, footer band, `.tray-specimen` | Primary link backgrounds |
| `--c-surface-alt` | `#232b2f` | 30% Secondary | — | Level-2 elevated `.content-panel`, sticky `thead`, open FAQ disclosures | Full-page canvas |
| `--c-border` | `#38444a` | 30% Secondary | — | `1px` structural band dividers, panel hairlines, table cell rules | Thick multi-pixel side stripes |
| `--c-border-subtle` | `color-mix(in srgb, var(--c-border) 55%, transparent)` | 30% Derived | — | Outer `.spec-sheet` side rails, table interior grid lines | Interactive focus indicators |
| `--c-border-strong` | `color-mix(in srgb, var(--c-brand) 52%, var(--c-border))` | 30% Derived | — | Active panel borders, hover edge highlights | Disabled states |
| `--c-brand` | `#d14715` | 10% Accent | `4.54:1` w/ `--c-on-brand` | Text link fill, `:focus-visible` outline, top accent rules, square list markers, caret | Large full-bleed background washes |
| `--c-on-brand` | `#ffffff` | 10% Accent Ink | `4.54:1` on `--c-brand` | Text & icons on `--c-brand` fills, `::selection` text | Body text on dark slate |
| `--c-brand-tint` | `color-mix(in srgb, var(--c-brand) 8%, var(--c-surface))` | 10% Derived | — | Featured table column cells, primary Best Fit panel, blockquote callout | Body prose background |
| `--c-brand-tint-strong` | `color-mix(in srgb, var(--c-brand) 15%, var(--c-surface-alt))` | 10% Derived | — | Featured table column header, row hover highlight | Unselected list items |
| `--c-text` | `#f0f4f6` | Ink | `16.45:1` on `--c-bg` | Headings, strong values, panel foregrounds, code text | Disabled elements |
| `--c-text-dim` | `#b6c3ca` | Ink | `9.03:1` on `--c-surface` | Body prose, FAQ answers, secondary descriptions | Display headlines |
| `--c-text-muted` | `color-mix(in srgb, var(--c-text-dim) 74%, var(--c-bg))` | Ink | — | Footnotes, secondary captions, code comments/punctuation | Interactive buttons |

### Syntax Highlighting (`--astro-code-*`)

`www/astro.config.mjs` uses Shiki's `'css-variables'` theme so rendered HTML contains zero inline hex literals. Declare `--astro-code-foreground: var(--c-text)`, `--astro-code-background: var(--c-surface)`, `--astro-code-token-keyword: var(--c-brand)`, `--astro-code-token-string: color-mix(in srgb, var(--c-brand) 42%, var(--c-text))`, `--astro-code-token-comment: var(--c-text-muted)`, and `--astro-code-token-punctuation: var(--c-text-muted)` inside `:root` so `<pre class="astro-code">` code blocks sit visibly on `#1b2124` over the `#121618` ground.

---

## 3. Typography Rules

- **Single typeface**: System monospace stack (`--font-mono`) only; never load or introduce secondary sans/serif fonts.
- **Numeric & wrapping discipline**: Apply `font-variant-numeric: tabular-nums` on tables and counters. Set `text-wrap: balance; overflow-wrap: break-word; min-inline-size: 0;` on all headings (`h1`–`h6`).
- **Sentence-case labels**: Keep table headers (`thead th`), panel headers, navigation links, and control buttons in **sentence case with `letter-spacing: 0`** — never use tracked uppercase micro-labels or inert ordinal eyebrows above headings.

| Role | Token / Selector | Size | Weight | Line Height | Tracking | Measure |
| --- | --- | --- | --- | --- | --- | --- |
| Display (`h1`) | `--fs-2xl` | `clamp(1.75rem, 5.2vw, 4.25rem)` | `700` | `1.02` | `-0.04em` | `16ch`–`20ch` |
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
- **Download Badges (`a:has(img)`)**:
  - **Default**: Transparent background, `0` padding, no shadow (`box-shadow: none`).
  - **Hover / Active**: `translateY(-2px)` on fine-pointer hover; `scale(0.98)` on `:active`.
- **Content Panels (`.content-panel`)**:
  - Clean tonal blocks (`background: var(--c-surface); color: var(--c-text); border: 0;`, square `0px` corners) relying on subtle tonal surface contrast (`#1b2124` over `#121618`) with **zero borders**. Never nest boxes over boxes.
- **Unordered Lists (`ul > li::before`)**:
  - Uses a crisp square marker token (`--icon-bullet`, `--icon-bullet-size: 0.42em`, `--icon-style-color: var(--c-brand)`), vertically centered via `inset-block-start: calc(0.5lh - var(--icon-bullet-size) / 2)` — intentionally distinct from FAQ chevron toggles (`--icon-chevron`).
- **Web & Favicon Icons (`www/public/icon.png`, `favicon*`, `apple-touch-icon.png`, `web-app-manifest-*.png`)**:
  - Generated from `src-tauri/icons/icon.png` by `www/generate-demo.mjs` with the red LEDs recolored cleanly to Signal Orange (`#d14715`) and masked with macOS rounded corners (`rx = 22.5%`). `src-tauri/icons/icon.png` remains unmasked for native Tauri/App Store builds.
- **macOS Topbar Live Preview (`.menubar-demo` + `.tray-specimen`)**:
  - Full-width darker borderless strip at the very top of the page (`#0b0e10`, `--c-menubar`, zero border) centering the unboxed `1039×43` live animated menu bar GIF (`better-resource-monitor.gif`, rendered with `--bg #0b0e10` so normal frames sit seamlessly inside the `#0b0e10` strip and `#D14715` alert frames illuminate cleanly) inside `<picture>` with automatic `prefers-reduced-motion: reduce` fallback to `better-resource-monitor-storage.png`, and conditional preload on `prefers-reduced-motion: no-preference`.
- **Comparison Tables (`.table-scroll`)**:
  - Horizontally scrollable `role="region"` (`tabindex="0"`), `border-collapse: separate; border-spacing: 0`, borderless container with subtle horizontal row hairlines only (`0` vertical dividers, `0` bottom border on last row), and outer columns flush (`padding-inline-start: 0` on first column, `padding-inline-end: 0` on last column) so every metric label sits cleanly on the left rail.
  - Column 2 (`Better Resource Monitor`) uses `--c-brand-tint-strong` header fill and `--c-brand-tint` body cell fill (`--c-brand-tint-strong` on row hover).
- **Code Workbench & Copy Button (`.code-panel` + `.copy-button`)**:
  - Unboxed `.code-panel` with a flush `--c-surface` `<pre>` directly beneath a borderless title/copy bar.
  - `.copy-button` is a single CSS-Grid-stacked morphing button (`display: inline-grid; white-space: nowrap; min-block-size: 32px; min-inline-size: 44px; border: 0; background: var(--c-surface); color: var(--c-text);`) that reserves the widest of its idle, copied, and short failure states upfront so state changes cause `0px` layout shift. Uses Emil Kowalski's interruptible `scale(0.92) + filter: blur(2px)` `180ms` `--ease-out` crossfade (`transform: scale(0.97)` on `:active`, opacity-only fallback under `prefers-reduced-motion: reduce`), hover gated to `@media (hover: hover) and (pointer: fine)` on idle state, Invoker Command (`command="--copy"`), and a `.sr-only[role="status"]` live region.
- **Native FAQ Disclosures (`.faq-disclosure`)**:
  - Non-exclusive `<details>` / `<summary>` aligned flush to the 12-column rail (`padding: var(--space-3) 0` on `<summary>`, `background: transparent` closed and `[open]`, `0` borders everywhere, fine-pointer `summary:hover` color shift to `--c-brand`, first item `open` by default, zero headings inside `<summary>`).
- **Comparison Index Cards (`.comparison-card`)**:
  - Borderless `--c-surface` cards (`--c-surface-alt` and `-2px` lift on fine-pointer hover) using internal `grid-template-rows: subgrid` alignment across asymmetric 3-column desktop tracks (`1.18fr 1fr 1fr`).

---

## 5. Layout Principles

- **Layout Sheet**: Centered `1200px` (`--max-width`) `.spec-sheet` aligned on a strict 12-column retícula (`--gutter`) over clean `#121618` ground with **zero** band divider borders or outer grid lines.
- **Overflow Prevention**: `overflow-x: clip` on both `html` and `body`; never `overflow-x: hidden` and never `100vw`. Image-bearing and text grid tracks always use `minmax(0, 1fr)`.
- **Spacing Scale**: `4px` base unit (`4, 8, 12, 16, 24, 32, 48, 64, 88px`). `.spec-sheet` enforces a uniform global `--band-gap: clamp(48px, 6vw, 64px)` flex column gap and vertical outer padding across every page (`48px` mobile → `64px` desktop) with `0` horizontal section border lines or per-band padding overrides.
- **Home Page Section Cadence** (preserving 100% of localized README & FAQ copy):
  1. **macOS Topbar Demo**: Full-width darker borderless `#0b0e10` bar (`--c-menubar`) at `y = 0` holding the unboxed `1039×43` live menu bar GIF (`<picture>` reduced-motion fallback) — matching line 1 of all 5 root `README*.md` files.
  2. **Hero Stage**: Asymmetric **8/4 split** directly below the topbar (`.hero-brand` lockup with macOS-rounded Signal Orange `icon.png` sized `calc(1lh + 1cap)` flush against `text-box: trim-both cap alphabetic` `<h1>` + tagline vs. right-aligned download badges + balanced `.hero-star-note` underneath).
  2. **Built for everyday monitoring**: Asymmetric **4/8 split** placing the product thesis and everyday overview ahead of the comparison table.
  3. **Comparison & Proof Matrix**: Clean section heading directly above the full-span sticky comparison ledger + quiet footnote bar (table header links replace redundant quick-link pills).
  4. **Installation Workbench**: Asymmetric **5/7 split** pairing distribution notes beside copyable Homebrew and Build-from-Source terminal panels.
  5. **Common Questions FAQ**: Unified **2-column** `<details>` disclosure grid combining `Who is it for` / `Best fit`, iStat Menus alternative FAQ, `When do warning alerts trigger?`, `Which macOS versions are supported?`, and core questions.
  6. **Credits & Footer**: **4/8** vertical chevron-marked Credits list flowing into the `#0b0e10` two-group footer (internal vs. external nav).

---

## 6. Depth & Elevation

Depth comes strictly from **tonal surface lightness steps and whitespace** — never borders between bands, FAQ underlines, nested panel frames, drop shadows, glassmorphism, or blur filters. Only data table rows retain subtle horizontal hairlines.

1. **Level 0 — Bar & Footer Bookends (`#0b0e10`)**: Full-width `.menubar-demo` strip at `y = 0` and `.site-footer` at page bottom.
2. **Level 1 — Document Ground (`#121618`)**: Viewport background, comparison tables, FAQ disclosure rows (closed and `[open]`), compatibility prose, and credits.
3. **Level 2 — Quiet Tonal Surfaces (`#1b2124`)**: `<pre class="astro-code">` code blocks (`--astro-code-background: var(--c-surface)`), `.copy-button`, and `.comparison-card`.
4. **Level 3 — Signal Emphasis (`--c-brand-tint` / `--c-brand` links / `4px` focus ring)**: Featured table column, primary Best Fit panel, and brand-filled links.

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
| `< 640px` (Mobile) | `1` | Single-column stacking; wrapping `.footer-links` rows; invisible `::after` coarse-pointer hit-target expansion on text links (`44px` minimum on copy and `<summary>` controls); `.table-scroll` scrolls horizontally with sticky first column |
| `640px–819px` | `6` | Single-column flow for overview, installation, credits, and comparison table with comfortable line measures |
| `820px–959px` | `6` | FAQ disclosures switch to 2 columns; `/comparison/` index switches to asymmetric 3-column `subgrid` (`1.18fr 1fr 1fr`) |
| `960px–1239px` | `12` | Full asymmetric splits (`8/4` Hero, `4/8` Overview, `5/7` Install, `4/8` Credits) |
| `>= 1240px` (`1280×800` – `1920×1080`) | `12` | `.spec-sheet` locks at `1200px` centered; Hero (`specimen`, `.hero-brand`, tagline, both badges) fits cleanly within `1280×800` above the fold; outer drafting-grid gutters grow past `1200px` |

---

## 9. Agent Prompt Guide

When editing or extending any page or component in `www/`:
- Anchor every color and spacing value to `:root` variables in [`Layout.astro`](www/src/layouts/Layout.astro) (`--c-bg: #121618`, `--c-surface: #1b2124`, `--c-surface-alt: #232b2f`, `--c-border: #38444a`, `--c-brand: #d14715`, `--c-text: #f0f4f6`, `--c-text-dim: #b6c3ca`).
- Maintain `0px` square geometry, `1px` hairline borders, pure monospace typography, and sentence-case untracked labels.
- Keep [`astro.config.mjs`](www/astro.config.mjs) on `shikiConfig: { theme: 'css-variables' }` so syntax highlighting uses tokens rather than inline hex colors.
- Keep [`site.webmanifest`](www/public/site.webmanifest) (`#121618`) and [`renderer.ts`](www/src/lib/renderer.ts) (`#101214` / `#D14715` / `#F8FAFC`) aligned with the cool Anodized Slate + Signal Orange system.
- Verify changes against `pnpm --filter www check`, `node scripts/check-locale-parity.mjs`, `pnpm build:www`, `pnpm dlx knip`, and Hallmark `sloplint.mjs`.

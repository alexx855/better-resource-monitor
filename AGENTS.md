# Resource Monitor

The root Tauri app has no web frontend/window: app wiring is in `src-tauri/src/lib.rs`, rendering in `tray_render.rs`. `www/` is a separate Astro marketing site and the only pnpm workspace. Prefer executable config over stale prose about feature names or macOS versions.

For local Rust coverage, run `cargo llvm-cov --lib --html --output-dir coverage/` in `src-tauri/`.

`pnpm generate:badges` regenerates localized download badges and patches README links.

Dead-code checks run with `pnpm dlx knip` with zero Knip config or exclusions (enforced by `scripts/knip-policy.test.mjs`). **Forbidden:** adding any `knip.*` config file, `package.json#knip` block, or ignore/exclude rules (`ignore`, `ignoreFiles`, `ignoreDependencies`, `ignoreBinaries`, `exclude`, etc.), or keeping unused scripts alive just to appease Knip. Always delete unused files/scripts/exports/dependencies or fix the real cause (static imports, root `.gitignore` for build outputs).

## Cross-surface contracts

- `www/src/content.config.ts` loads root localized `README*.md` into the website; README edits affect the site.
- Review translation quality when changing localized copy.
- Image routes in `www/src/pages/images/[id].png.ts` run at build time in Node, not Cloudflare. Preserve native `@resvg/resvg-js` SSR externalization and vendored fonts in `www/src/assets/fonts`; builds need no Google Fonts fetches.
- For tray visual changes, regenerate marketing art through `src-tauri/examples/render_tray_icon.rs`; never hand-redraw `www/public/better-resource-monitor*.png` independently.
- App Store builds use repo feature `app-store`; sysinfo uses dependency feature `apple-app-store`. Keep GPU sampling through public IOAccelerator in `src-tauri/src/gpu.rs`; no GPU stub or obsolete private IOReport workaround.

## Website decisions

- Do not add skip-to-content unless persistent navigation/repeated chrome is added before main content.
- Follow `DESIGN.md` and `www/src/layouts/Layout.astro` for links: all text links, including language/footer navigation, use the same brand-filled style (white text, no underline). `a:has(img)` badges remain transparent without shadow; `.comparison-card` retains its card treatment.
- Place the live tray demo GIF (`better-resource-monitor.gif`) inside a persistent non-interactive full-width `#1b2124` topbar (`header.site-topbar`) rendered across every page via `Layout.astro` for seamless cross-document view transitions, and at the top (line 1) of all root `README*.md` files.
- Render the brand lockup (icon + title + subtitle) across subpages via a compact clickable `a.brand-lockup-link` home link above `<main>` inside `Layout.astro` using shared cross-document view-transition morphing (`brand-mark`, `brand-title`, `brand-tagline`) and uniform `--band-gap` spacing.
- Keep layouts clean, full-width, and borderless without horizontal divider rules or boxes-over-boxes: separate bands via uniform spacing and strictly 3 colors + white (`#121618` 60% ground, `#1b2124` 30% topbar/footer/surfaces, `#d14715` 10% Signal Orange accent, `#ffffff` ink), reserving subtle horizontal hairlines strictly for data table rows.
- Keep `www/public/icon.png` masked with native macOS rounded corners via `www/generate-demo.mjs`, leaving `src-tauri/icons/icon.png` unmasked for Tauri/App Store builds.

## Releases

- `.github/workflows/release.yml` owns the version-bump PR/merge, draft, paired builds and App Review submission. From 1.1.13, only `.github/workflows/publish.yml` publishes the final tag and release after Apple distribution and storefront checks, then updates Homebrew.
- `.github/workflows/testflight.yml` is the only App Store upload path, using trusted `main` scripts/config and CI provisioning; no local packaging fallback. It owns monotonic `CFBundleVersion` via run number and UTC timestamp floor.

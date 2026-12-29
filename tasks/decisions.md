# Architecture Decisions — Grodzinski Bakery website

<!-- Log all significant decisions here -->

## 2026-12-15 — Reconciling `main` and `live-build`
- `live-build` had diverged: 19 commits (holiday/catering photos and data) that `main` didn't have. Merged `live-build` into the working branch instead of cherry-picking, so production history stays fast-forwardable.
- On conflict of intent, `main` wins for the menu: kept `main`'s `App.jsx` menu routes, `MenuHub.tsx` and `MenuLayout.tsx` over production's "Coming Soon" versions. Everything else from production was kept as-is, including the 50s marquee speed.

## 2026-12-15 — Accessibility fixes stay inside the palette
- Contrast fixes use tokens that already exist (`--color-blue-ink`, `--color-gold-text`, `--brown-500`). No new colours.
- `.btn--ghost` is for dark surfaces. The light 404 page gets a scoped override instead of a global change (Catering still uses ghost on dark).
- Home gallery dots: 27 dots of 6px can't meet WCAG 2.5.8 target size without a layout change. They stay visible and mouse-clickable, but they're `aria-hidden` with `tabIndex=-1`. The labelled thumbnail buttons are the equivalent control (2.5.8 "equivalent" exception).

## 2026-12-15 — Dietary filter tests removed
- The filter UI and Zustand store were removed in `e71af93`. Its spec was testing a feature that no longer exists, so it was deleted, not skipped.
## 2026-12-15

- **Price list mirrors menuDisplay.ts.** Extras are POS holiday SKUs. Non-Jewish holidays are excluded per client decision of 2026-05-19. Where one SKU has two POS prices, show the lower as "from".
- **launch-review script uses `sharp`.** `sharp` is already present as a transitive dependency of vite-imagetools. No new package was installed. The script falls back to sha1-only comparison if `sharp` is unavailable.
- **Duplicate decisions are made by James in launch-review.html.** Decisions are stored in localStorage and exported as JSON. They are not auto-applied.

## 2026-12-28 — Privacy policy
- Written to PIPEDA (still in force; Bill C-36 is only tabled) and the Privacy Commissioner's openness and cross-border guidance.
- It describes only what the site really does: Web3Forms, Cloudflare, Railway, Google Maps and Fonts. Update it if any of these change, or if analytics, ordering or a mailing list is added.
- `main` is the deployed branch. The 2026-12-15 entry treating `live-build` as production was wrong; `main`'s CSS (36s marquee) is kept.

## 2026-12-29 — Image compression
- Photos are WebP. Small copies live in `public/images/sized/` and are committed, so the Railway build is unchanged. If a copy is missing, the page falls back to the full photo; a test also catches it.
- `scripts/build-images.mjs` uses `sharp`, already installed through vite-imagetools. No new package.
- `logo.png` stays a PNG (shrunk) because social previews and structured data link to it.

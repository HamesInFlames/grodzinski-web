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

# Architecture Decisions — Grodzinski Bakery website

<!-- Log all significant decisions here -->

## 2026-12-15

- **Price list mirrors menuDisplay.ts.** Extras are POS holiday SKUs. Non-Jewish holidays are excluded per client decision of 2026-05-19. Where one SKU has two POS prices, show the lower as "from".
- **launch-review script uses `sharp`.** `sharp` is already present as a transitive dependency of vite-imagetools. No new package was installed. The script falls back to sha1-only comparison if `sharp` is unavailable.
- **Duplicate decisions are made by James in launch-review.html.** Decisions are stored in localStorage and exported as JSON. They are not auto-applied.

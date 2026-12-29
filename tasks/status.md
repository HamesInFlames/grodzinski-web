# Session Status — Grodzinski Bakery website

## Last session
- **Date:** 2026-12-29
- **What was done:** Image compression (home page on a phone 25.6 MB to 2.4 MB). Chris approved the privacy policy. Verified: build, typecheck, Playwright 70/70, all 19 pages compared before/after at 1440px and 375px, no broken images.
- **What's next:** James reviews, then merge the branch to `main` (deploys).

## Previous: 2026-12-28
- **Date:** 2026-12-28
- **Tool used:** Claude Code (cloud), branch `claude/elegant-bohr-tc12y2`
- **What was done:** Merged `main` into the branch. Made the contact form phone field optional. Drafted `/privacy` with a contact form note and footer link. Recorded Chris's answers. Corrected the docs: production deploys from `main`, not `live-build`.
- **Verified:** build, typecheck, Playwright 66/66, checked at 1440px and 375px.
- **What's next:** Chris approves the policy, then merge to `main`. Then image compression and SEO (`tasks/launch-checklist.md`).

## Earlier: 2026-12-15 (two parallel sessions)
- **Date:** 2026-12-15
- **Tool used:** Claude Code (cloud), branch `claude/elegant-bohr-tc12y2`
- **What was done:**
  - Found that `live-build` (production) had 19 commits missing from `main`: new Rosh Hashanah/Sukkot photos, Hanukkah donut photos, the catering Scoop Platter and a slower marquee. Merged them into this branch and kept `main`'s full Menu in place of production's "Coming Soon" `/menu`.
  - Accessibility: fixed contrast on the "View Price List" pill (every menu and holiday page), the Visit Us "Today" tag and the 404 page. Took the 27 tiny gallery dots out of keyboard focus and the a11y tree (the thumbnails are the accessible control). axe reports 0 violations on every route at 1440px and 375px.
  - Tests: smoke and a11y specs used old holiday slugs that silently rendered "Holiday not found". They now cover all 6 menu groups, all 6 holidays, the price list and the 404 page. Removed the spec for the dietary filter that was deleted in `e71af93`. 62/62 pass.
  - `sitemap.xml` now lists all 19 live routes (dropped `/gallery`, which redirects). README updated to match the code.
  - Verified: `npm run build` ✔, `npm run typecheck` ✔, `npx playwright test` 62/62 ✔, no broken images. Pages checked visually at 1440px and 375px.
- **What's next:** James approves merging this into `live-build`, which puts the Menu live. Then the client items in `tasks/todo.md`.
- **Note:** the pinned `@playwright/test` expects a browser build this cloud container doesn't have. Here, run it with `launchOptions.executablePath: '/opt/pw-browsers/chromium'`. On a local machine, `npx playwright install chromium` is enough.
- **Tool used:** Claude Code
- **What was done:** Rebuilt src/data/priceList.ts so /price-list mirrors every menu and holiday item (115 priced rows; 116 site items) with Square CSV prices, plus 54 extra POS holiday SKUs for Rosh Hashanah/Sukkot, Hanukkah, Purim and Shavuot. Added `npm run launch-review` (scripts/build-launch-review.mjs produces launch-review.html) with Missing photos, Price list and Duplicates tabs and a decision export.
- **What's next:** James reviews launch-review.html and exports decisions. Then apply decisions (photo swaps, removals). Shoot the 4 missing photos. Confirm the 10 "Ask in store" prices.
- **Photos wired (2026-12-15):** added round-challah.webp and honey-cake-bundt.webp (client phone photos); mapped Rosh Round Challah, Rosh Honey Cake, Yom Kippur Honey Loaf, Honey Cake, Gift Baskets and Gift Cookie Boxes to real photos (missing 13 -> 7). Also wired Hanukkah Latkes to holiday/hanukkah/latkes.webp (missing now 6); that latkes photo is a stock placeholder and needs replacing with the bakery's own photo.
- **Reconcile live photos (2026-12-15, branch feat/reconcile-live-photos):** cherry-picked live-build photo commits a9cd9cd, d1fe0ca, 2d09c82, fdc8418 onto main; kept main's price list and photo map, updated PRICE_HOLIDAY_SECTIONS to the new holiday item names; removed redundant honey-cake-bundt.webp (old sufganiyot photos archived to archive/images by fdc8418). launch-review: unmatched 0.
- **Missing photos now 4:** Cakes & Loaf / Orange; Cakes & Loaf / Lemon Poppy; Yom Kippur / Honey Cake (stand-in: shares Honey Bundt Cake photo); Hanukkah / Cookie Boxes.
- **Latkes note:** Hanukkah Latkes uses holiday/hanukkah/latkes.webp, a stock placeholder; replace with the bakery's own photo.
- **Mishloach Manot photo (2026-12-15):** Mishloach Manot now uses Carolina's photo from WhatsApp (2026-12-15), saved as holiday/purim/mishloach-manot.webp.

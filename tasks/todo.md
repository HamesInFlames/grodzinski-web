# Tasks — Grodzinski Bakery website

## In progress
- [ ] **Put the Menu live:** merge `claude/elegant-bohr-tc12y2` (or `main` once it's merged there) into `live-build`. Railway auto-deploys `live-build`, so this needs James's go-ahead.

## Blocked (waiting on client / James)
- [ ] Missing photos (placeholder logo showing):
  - Yom Kippur: Honey Loaf, Honey Cake, Gift Baskets, Gift Cookie Boxes. Rosh Hashanah has real photos of these products (`honey-loaf.webp`, `honey-bundt-cake.webp`, `gift-basket.webp`, `cookie-gift-box-*.webp`). Decide whether to reuse them.
  - Hanukkah: Cookie Boxes, Latkes · Purim: Mishloach Manot · Loaf: Orange, Lemon Poppy
- [ ] Pesach product list (not in the Square export; Carolina adds seasonally). Pesach is not on the site.
- [ ] Kosher-term spelling: confirm "Chalav Yisroel" vs "Cholov Yisroel" (marquee uses "Chalav").
- [ ] Contact email: the site shows `north@grodzbakery.com`, and the Web3Forms key sends to `info@grodzbakery.com`. Confirm both are right.

## Nice to have
- [ ] Redirect old holiday URLs (`/holidays/rosh-hashanah`, `/holidays/chanukah`, ...) to the new slugs, if any were shared or indexed. Today they render "Holiday not found".
- [ ] Remove the now-unused "Coming Soon" CSS (`src/App.css`, "COMING SOON — Placeholder pages") once the menu is live.
- [ ] Bump `@playwright/test` to match the installed browser, or document `npx playwright install`.

## Completed
- [x] 2026-12-15: Merged `live-build` content (holiday + catering photos, Scoop Platter) back into the full-menu branch
- [x] 2026-12-15: Cleared all axe WCAG 2.2 AA violations at 1440px and 375px
- [x] 2026-12-15: Tests updated to the current routes (62/62 passing)
- [x] 2026-12-15: Sitemap and README updated

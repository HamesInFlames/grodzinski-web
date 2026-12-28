# Tasks — Grodzinski Bakery website

## In progress
- [ ] Merge `claude/elegant-bohr-tc12y2` into `main` (deploys to production): privacy page, accessibility fixes, sitemap. Full list: `tasks/launch-checklist.md`.
- [ ] Launch: review launch-review.html, export decisions JSON
- [ ] crown-challah.webp and crown-babka.webp are byte-identical. One item shows the wrong photo; reshoot or replace one.
- [ ] Prices "Ask in store" (no POS match): Square Sesame, Raisin, Streusel challah; Bilkas Water, Whole Wheat, Sourdough, Raisin, Streusel; Personal Desserts; Conchas.
- [ ] Prices assumed from nearest POS row (verify in store): Cakes Lemon/Red Velvet/Carrot/Checkerboard; Assorted Cheese; Assorted Bourekas; Apple Streusel; Danishes; Poppy Danish; Whole Wheat Challah.
- [ ] POS price conflicts (lower shown as "from"): Rosh cookie boxes, cookie kit, honey jars, plates; Chanukah cookie kit; Purim vs Mishloach Manot bowls/baskets/bag.

## Blocked (waiting on client / James)
- [ ] Photos: Orange loaf, Lemon Poppy loaf, Hanukkah Cookie Boxes. Latkes uses a stock photo and Yom Kippur Honey Cake a stand-in.
- [ ] Instagram and Facebook links; kosher spelling and email confirmation; price list corrections; policy approval.

## Nice to have
- [ ] Redirect old holiday URLs (`/holidays/rosh-hashanah`, `/holidays/chanukah`, ...) to the new slugs, if any were shared or indexed. Today they render "Holiday not found".
- [ ] Remove the now-unused "Coming Soon" CSS (`src/App.css`, "COMING SOON — Placeholder pages") once the menu is live.
- [ ] Bump `@playwright/test` to match the installed browser, or document `npx playwright install`.

## Completed
- [x] 2026-12-15: Merged `live-build` content (holiday + catering photos, Scoop Platter) back into the full-menu branch
- [x] 2026-12-15: Cleared all axe WCAG 2.2 AA violations at 1440px and 375px
- [x] 2026-12-15: Tests updated to the current routes (62/62 passing)
- [x] 2026-12-15: Sitemap and README updated
- [x] 2026-12-28: Privacy policy page drafted. Pesach dropped (bakery is closed for it).

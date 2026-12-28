# Grodzinski — launch checklist (James)

Audit of the live site (grodzinskinorthbakery.com) on 2026-12-28, production = `main` @ `f824a6d`.
**Correction:** Railway deploys `main`, not `live-build` (checked in GitHub deployments and against the live CSS file). Pushing to `main` puts changes live. `live-build` still has the "Coming Soon" menu; don't deploy it.
Items that need Chris or Carolina were sent to them on WhatsApp. They're listed at the bottom so you can tick them off as replies come in.

---

## 1. Speed (biggest problem)
Home page is **25 MB** on mobile. Its main image takes **~20 s** to appear. Lighthouse Performance is **53**, and pages shift while loading (layout shift 0.28).

- [ ] Convert `public/images/home/*.png` to WebP at the size they're shown. The folder is 32 MB; each `thumbnail_*.png` is ~2.3 MB:
  - `thumbnail_breaks_rolls.png`, `thumbnail_babkas.png`, `thumbnail_cookies.png`, `thumbnail_challahs.png`, `thumbnail_danishes_sweets.png`, `thumbnail_cakes.png`, `thumbnail_slider*.png`
  - `logo.png` (1.7 MB), `cor_logo_white.png` (1 MB)
- [ ] Convert `public/gallery/cake-*.png` to WebP (7.5 MB across 27 files)
- [ ] Delete `public/images/coming-soon.png` (1.7 MB) once nothing uses it
- [ ] Add `width`/`height` (or `aspect-ratio`) to home and gallery images to stop the layout shift
- [ ] Re-run Lighthouse on `/` and `/menu/cakes-loaf` (mobile). Target: Performance 90+, LCP under 2.5 s

## 2. SEO: Google can only see the home page properly
- [ ] **Per-page canonical tag.** Every page currently has `<link rel="canonical" href="https://grodzinskinorthbakery.com/">`, so Google treats the menu and holiday pages as copies of the home page.
- [ ] **Per-page meta description and `og:title`/`og:url`.** All pages share the home description.
- [ ] Page titles for **Catering, About, Visit Us and 404**. They use the default home title; Menu, Holidays and Price List already set their own.
  - React 19 hoists `<title>`, `<meta>` and `<link>` rendered inside a component into `<head>`, so each page can set its own without a library.
- [ ] Decide on **pre-rendering**. `index.html` ships an empty `<div id="root">`, so WhatsApp, Facebook and iMessage link previews show the home title for every page. Only pre-rendering (build-time HTML per route) fixes those previews.
- [ ] **404 returns HTTP 200.** At minimum, add `<meta name="robots" content="noindex">` on the NotFound page and holiday "not found" state. A real 404 status needs pre-rendering or a host/Cloudflare rule.
- [ ] Update `public/sitemap.xml`: live lists 6 URLs including `/gallery`, which redirects. Already done on `claude/elegant-bohr-tc12y2` (commit `b8467e1`).
- [ ] After deploy: submit the sitemap in Google Search Console and request indexing for `/menu` and `/holidays`.

## 3. Cloudflare (deployment config, your call)
- [ ] 301 redirect `www.grodzinskinorthbakery.com` → `grodzinskinorthbakery.com`. www currently serves a duplicate copy of the site with a 200.
- [ ] Optional: enable HSTS. Only `x-content-type-options` is set today.

## 4. Accessibility, tests, sitemap, README (done, not live)
- [x] `main` is merged into `claude/elegant-bohr-tc12y2`; the branch is now `main` plus these fixes
- [ ] Merge the branch into `main` to put them live

## 5. Privacy (drafted, not live)
- [x] `/privacy` page, note above the Send button, footer link, sitemap entry
- [ ] Web3Forms dashboard: confirm the form's retention is not set to "Never". The policy says up to three years, matching Web3Forms' privacy policy. If you shorten it, update `src/pages/Privacy.jsx`
- [ ] Decide: make the phone field optional. It is required now, but email is enough to reply, and PIPEDA limits required fields to what is needed.
- [ ] Get the registered legal/business name of the bakery and add it to the policy
- [ ] Chris confirms the promises: 30-day replies, deleting old messages, only necessary staff read the inbox
- [ ] Chris reads and approves the policy (it names him and makes promises for the bakery)
- [ ] Federal Bill C-36 (second reading, Nov 30, 2026) would replace PIPEDA. Review the policy if it passes.

## 6. Smaller clean-ups
- [ ] Redirect the old holiday URLs (`/holidays/rosh-hashanah`, `/chanukah`, `/sukkot`, ...) to the new pages. They show "Holiday not found" today.
- [ ] Remove the unused "Coming Soon" CSS in `src/App.css`
- [ ] Bump `@playwright/test`, or note `npx playwright install chromium` in the README
- [ ] Click "Visit Tova's Bakery" on the live site. It couldn't be checked from the cloud session.

---

## Chris's answers (2026-12-28)
- [x] Pesach: closed, no products. No Pesach page.
- [x] Privacy contact: Chris Placencia, info@tovasbakery.com. Form details used for nothing besides replying.
- [ ] Instagram and Facebook: yes to both, **links still needed** → footer
- [ ] One "yes" covers either the kosher spelling or the emails. Confirm "Chalav" (not "Cholov") and that both email addresses are right. Nothing changed for now.
- [ ] Price list: Chris is working on it
- [ ] Photos (no answer yet): Orange loaf, Lemon Poppy loaf, Hanukkah cookie boxes

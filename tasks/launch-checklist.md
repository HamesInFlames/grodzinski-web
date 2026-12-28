# Grodzinski — launch checklist (James)

Audit of the live site (grodzinskinorthbakery.com) on 2026-12-28, production = `live-build` @ `789a31f`.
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

## 4. Accessibility fixes (done, not live)
These are on `claude/elegant-bohr-tc12y2`. Re-apply them on top of current `main` and skip merge commit `ee52f3e`, which your own reconciliation replaced:
- [ ] `cb5476f`: contrast fixes ("View Price List" pill, Visit Us "Today" tag, 404 page) and the gallery dots
- [ ] `a1d23d4`: tests for the current routes (old holiday slugs passed while testing nothing)
- [ ] `b8467e1`: sitemap and README
- [ ] `5892c87`: task files (may conflict; merge by hand)
- [ ] Run `npm run build`, `npm run typecheck` and `npx playwright test`, then check pages at 1440px and 375px

## 5. Privacy
- [ ] Add a short `/privacy` page: what the contact form collects (name, email, phone, message), why, who to contact, and that Web3Forms delivers it by email. Needs Chris's answers (see below).
- [ ] Add a one-line note under the contact form that links to it
- [ ] Link it in the footer

## 6. Smaller clean-ups
- [ ] Redirect the old holiday URLs (`/holidays/rosh-hashanah`, `/chanukah`, `/sukkot`, ...) to the new pages. They show "Holiday not found" today.
- [ ] Remove the unused "Coming Soon" CSS in `src/App.css`
- [ ] Bump `@playwright/test`, or note `npx playwright install chromium` in the README
- [ ] Click "Visit Tova's Bakery" on the live site. It couldn't be checked from the cloud session.

---

## Waiting on Chris / Carolina (sent on WhatsApp)
- [ ] Photos: Orange loaf, Lemon Poppy loaf, Hanukkah cookie boxes → `src/data/productPhotoMap.ts` (they currently show "Photo coming soon")
- [ ] Pesach product list and prices → new holiday section in `src/data/menuDisplay.ts` and `src/data/priceList.ts`
- [ ] Spelling: "Chalav Yisroel" or "Cholov Yisroel" → `src/components/KosherBanner.tsx`
- [ ] Email: public address (`north@grodzbakery.com`) vs form inbox (`info@grodzbakery.com`)
- [ ] Instagram / Facebook / Google reviews links → footer
- [ ] Privacy answers: who handles privacy questions, and whether form details are used for anything besides replying
- [ ] Price list corrections from their read-through

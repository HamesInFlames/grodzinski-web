/**
 * build-launch-review.mjs — Website launch checklist generator
 *
 * Builds a single self-contained `launch-review.html` (repo root) you can
 * double-click to open (no server). Three tabs for the owner to review:
 *   1. Missing photos   — site items with no real photo (placeholder, unmapped,
 *                         file missing, or a stand-in used for a different item)
 *   2. Price list       — every site item with its price-list entry + POS holiday
 *                         items that are not on the website
 *   3. Duplicates       — decision cards (duplicate photos, same item listed twice,
 *                         price conflicts, unused photos). Decisions are saved in
 *                         localStorage and can be exported/imported as JSON.
 *
 * Sources (read at run time, never modified):
 *   src/data/menuDisplay.ts, src/data/productPhotoMap.ts, src/data/priceList.ts,
 *   grodzinski_products.csv, public/images/products/**, src/** (for unused check)
 *
 * Run: npm run launch-review   (or: node scripts/build-launch-review.mjs)
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PRODUCTS_DIR = resolve(ROOT, 'public/images/products');
const OUT_PATH = resolve(ROOT, 'launch-review.html');
const REL_BASE = 'public/images/products';
const HAMMING_MAX = 4; // dHash bits (of 64)
const MAD_MAX = 12; // 16x16 greyscale mean abs diff (0-255), second check

// Keep identical to ProductShowcase.slugify / productPhotoMap.slugify.
function slugify(name) {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Same helper as build-photo-audit.mjs, except the declaration is located as
// `const NAME` so a mention of the name in a comment cannot be picked up.
function extractLiteral(src, name) {
  const m = new RegExp('const\\s+' + name + '\\b').exec(src);
  if (!m) throw new Error(`Could not find ${name} in source`);
  const eqIdx = src.indexOf('=', m.index);
  if (eqIdx === -1) throw new Error(`Could not find '=' after ${name}`);

  let i = eqIdx + 1;
  while (i < src.length && src[i] !== '[' && src[i] !== '{') i++;
  const open = src[i];
  const close = open === '[' ? ']' : '}';

  let depth = 0;
  let quote = null;
  let inLine = false;
  let inBlock = false;
  const start = i;
  for (; i < src.length; i++) {
    const c = src[i];
    const next = src[i + 1];
    if (inLine) { if (c === '\n') inLine = false; continue; }
    if (inBlock) { if (c === '*' && next === '/') { inBlock = false; i++; } continue; }
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && next === '/') { inLine = true; i++; continue; }
    if (c === '/' && next === '*') { inBlock = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) { i++; break; } }
  }
  const literal = src.slice(start, i);
  // eslint-disable-next-line no-eval
  // Top-level `const X = 'string';` lines (e.g. shared notes in priceList.ts) are made available.
  const prelude = (src.match(/^const \w+\s*=\s*(?:'[^'\n]*'|"[^"\n]*");$/gm) || []).join('\n');
  return (0, eval)('(function(){' + prelude + '\nreturn (' + literal + ');})()');
}

// RFC-4180-ish CSV parser: quoted fields may contain commas, quotes ("") and newlines.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let f = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(f); f = ''; rows.push(row); row = [];
    } else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ''));
}

const SIZE_WORDS = new Set(['small', 'large', 'medium', 'big', 'mini', 's', 'l', 'm', 'xl', 'inch', 'pack', 'x']);
// Name matching key: lowercase, no punctuation/digits/sizes, singular tokens.
// POS spelling variants → site spelling.
const TOKEN_ALIASES = { hamentashen: 'hamantaschen', hamantosh: 'hamantaschen', hamentash: 'hamantaschen', choc: 'chocolate', choco: 'chocolate', rectang: 'rectangle', challa: 'challah', bubka: 'babka', donut: 'sufganiyot' };
function nameTokens(s) {
  return s
    .replace(/([a-z])([A-Z])/g, '$1 $2') // AppleCupcakes → Apple Cupcakes
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\d+(\.\d+)?/g, ' ')
    .replace(/[^a-z]+/g, ' ')
    .split(' ')
    .filter((t) => t && !SIZE_WORDS.has(t))
    .map((t) => (/(x|ch|sh)es$/.test(t) ? t.slice(0, -2) : t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t))
    .map((t) => TOKEN_ALIASES[t] || t);
}
function sameNameLoose(a, b) {
  const A = nameTokens(a);
  const B = nameTokens(b);
  if (!A.length || !B.length) return false;
  if (A.join(' ') === B.join(' ')) return true;
  const [s, l] = A.length <= B.length ? [A, B] : [B, A];
  return s.length >= 2 && s.every((t) => l.includes(t));
}

// Self-checks (run every build; cheap).
assert.deepEqual(parseCsv('a,"b,c","d ""x""\ne"\n1,2,3'), [['a', 'b,c', 'd "x"\ne'], ['1', '2', '3']]);
assert.ok(sameNameLoose('Honey Loaf  L', 'Honey Loaf'));
assert.ok(sameNameLoose('Cookie box', 'Gift Cookie Boxes'));
assert.ok(!sameNameLoose('Fancy', 'Latkes'));
assert.ok(!sameNameLoose('Plain', 'Everything'));

// --- Load source data --------------------------------------------------------

const read = (p) => readFileSync(resolve(ROOT, p), 'utf-8');
const menuSrc = read('src/data/menuDisplay.ts');
const MENU_GROUPS = extractLiteral(menuSrc, 'MENU_GROUPS');
const HOLIDAY_SECTIONS = extractLiteral(menuSrc, 'HOLIDAY_SECTIONS');
const PHOTO_BY_ID = extractLiteral(read('src/data/productPhotoMap.ts'), 'PHOTO_BY_ID');
const priceSrc = read('src/data/priceList.ts');
const PRICE_GROUPS = extractLiteral(priceSrc, 'PRICE_GROUPS');
const PRICE_HOLIDAYS = extractLiteral(priceSrc, 'PRICE_HOLIDAY_SECTIONS');
const csvRows = parseCsv(read('grodzinski_products.csv')).slice(1).map((r) => ({
  section: r[0] || '', group: r[1] || '', category: r[2] || '', item: (r[3] || '').trim(),
  price: (r[4] || '').trim(), unit: r[5] || '',
}));

function walk(dir, prefix = '') {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(resolve(dir, e.name), rel));
    else if (/\.(webp|png|jpe?g|avif|svg)$/i.test(e.name)) out.push(rel);
  }
  return out;
}
const allFiles = walk(PRODUCTS_DIR).sort();
const onDisk = new Set(allFiles);
const imageFiles = allFiles.filter((f) => !/\.svg$/i.test(f));

const photoMap = new Map();
for (const [id, its] of Object.entries(PHOTO_BY_ID)) {
  for (const [name, file] of Object.entries(its)) photoMap.set(`${id}::${slugify(name)}`, file);
}

const relUrl = (file) => (file ? encodeURI(`${REL_BASE}/${file}`) : null);

// --- Site items (menu + holidays + holiday showcases) ------------------------

const siteItems = []; // {id,pageId,page,section,name,breadcrumb,file,exists,kind}
const seenIds = new Set();
function addSite(pageId, page, section, ns, name, kind, label) {
  const id = `${pageId}|${ns}|${slugify(name)}`;
  if (seenIds.has(id)) return; // same item listed in items[] and a showcase
  seenIds.add(id);
  const file = photoMap.get(`${ns}::${slugify(name)}`) || null;
  siteItems.push({
    id, pageId, page, section, name, kind, ns, label,
    breadcrumb: kind === 'menu' ? `Menu › ${page} › ${section}` : `Holidays › ${page}` + (section ? ` › ${section}` : ''),
    file, exists: file ? onDisk.has(file) : false,
    photoRel: file ? relUrl(file) : null,
  });
}
for (const g of MENU_GROUPS) {
  for (const s of g.sections) for (const n of s.items) addSite(g.id, g.title, s.heading, s.photoGroupId || g.id, n, 'menu');
}
for (const h of HOLIDAY_SECTIONS) {
  for (const n of h.items) addSite(h.id, h.title, '', h.id, n, 'holiday');
  for (const sc of h.showcases || []) for (const n of sc.items) addSite(h.id, h.title, sc.heading, sc.photoGroupId || h.id, n, 'holiday', sc.itemLabel);
}

// Hero / assorted images referenced from menuDisplay (not per-item).
const heroUsage = new Map(); // file -> [label]
function addHero(url, label) {
  const m = url && /^\/images\/products\/(.+)$/.exec(url);
  if (!m) return;
  if (!heroUsage.has(m[1])) heroUsage.set(m[1], []);
  heroUsage.get(m[1]).push(label);
}
for (const g of MENU_GROUPS) {
  addHero(g.image, `Hero: ${g.title}`);
  for (const s of g.sections) addHero(s.assortedImage, `Hero: ${g.title} › ${s.heading}`);
}
for (const h of HOLIDAY_SECTIONS) addHero(h.image, `Hero: ${h.title}`);

// --- Tab 1: missing photos ---------------------------------------------------

const fileUsers = new Map(); // file -> site items
for (const it of siteItems) {
  if (!it.file) continue;
  if (!fileUsers.has(it.file)) fileUsers.set(it.file, []);
  fileUsers.get(it.file).push(it);
}
const fileTokens = (file) => new Set(nameTokens(file.split('/').pop().replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')));
const overlapScore = (it, toks) => nameTokens(it.name).filter((t) => toks.has(t)).length;

function missingReason(it) {
  if (!it.file) return 'Unmapped (no entry in photo map)';
  if (/photo-coming-soon\.svg$/.test(it.file)) return 'Placeholder (photo-coming-soon.svg)';
  if (!it.exists) return 'Mapped file not on disk';
  // A generic holiday item replaced by a same-named showcase (Hanukkah "Sufganiyot") shares its photo legitimately.
  const showcaseHeads = new Set(HOLIDAY_SECTIONS.flatMap((h) => (h.showcases || []).map((sc) => `${h.id}|${slugify(sc.heading)}`)));
  const users = fileUsers.get(it.file).filter((u) => !(u.kind === 'holiday' && !u.section && showcaseHeads.has(`${u.pageId}|${slugify(u.name)}`)));
  const slugs = new Set(users.map((u) => slugify(u.name)));
  if (slugs.size > 1) { // used under different names: legit only for the best name match
    const toks = fileTokens(it.file);
    const scores = users.map((u) => overlapScore(u, toks));
    const max = Math.max(...scores);
    if (overlapScore(it, toks) < max || max === 0) {
      const others = [...new Set(users.filter((u) => slugify(u.name) !== slugify(it.name)).map((u) => u.name))];
      return `Stand-in: same photo as ${others.join(', ')}`;
    }
  }
  return null;
}
const missing = [];
for (const it of siteItems) {
  const reason = missingReason(it);
  if (reason) missing.push({ id: it.id, page: it.page, name: it.name, breadcrumb: it.breadcrumb, file: it.file, photoRel: it.exists ? it.photoRel : null, reason });
}
const missingIds = new Set(missing.map((m) => m.id));

// --- Tab 2: price list -------------------------------------------------------

const priceKey = (pageId, heading, name) => `${pageId}|${slugify(heading)}|${slugify(name)}`;
const priceEntries = new Map(); // key -> {item, used}
for (const g of PRICE_GROUPS) for (const s of g.sections) for (const p of s.items) priceEntries.set(priceKey(g.id, s.heading, p.name), { p, g: g.title, sec: s.heading, used: false, pageId: g.id });
for (const h of PRICE_HOLIDAYS) for (const p of h.items) priceEntries.set(priceKey(h.id, '', p.name), { p, g: h.title, sec: '', used: false, pageId: h.id });

const priceRows = []; // {page,section,item,price,note,status,breadcrumb}
function priceStatus(p) {
  if (!p) return 'unmatched';
  if (!p.price || !String(p.price).trim()) return 'noprice';
  if (/ask in store/i.test(p.price) || /ask in store/i.test(p.note || '')) return 'ask';
  return 'ok';
}
for (const it of siteItems) {
  // A generic holiday item replaced by a showcase of the same name (Hanukkah "Sufganiyot") is not priced separately.
  const hs = it.kind === 'holiday' && HOLIDAY_SECTIONS.find((h) => h.id === it.pageId);
  if (hs && !it.section && (hs.showcases || []).some((sc) => slugify(sc.heading) === slugify(it.name))) continue;
  const heading = it.kind === 'menu' ? it.section : '';
  let e = priceEntries.get(priceKey(it.pageId, heading, it.name));
  let via = '';
  if (!e && it.kind === 'holiday' && it.section) {
    e = priceEntries.get(priceKey(it.pageId, '', `${it.name} ${it.section}`));
    if (e) via = `price name "${e.p.name}"`;
  }
  // Photo-only showcase keys ("Donuts 1") display as their itemLabel ("Donuts"), so price them under that.
  if (!e && it.label) {
    e = priceEntries.get(priceKey(it.pageId, '', `${it.label} ${it.section}`));
    if (e) via = `price name "${e.p.name}"`;
  }
  if (e) e.used = true;
  priceRows.push({
    kind: it.kind, pageId: it.pageId, page: it.page, section: it.section, item: it.name,
    price: e ? e.p.price : '', note: [e && e.p.note, via].filter(Boolean).join(' · '), status: priceStatus(e && e.p),
  });
}
for (const e of priceEntries.values()) {
  if (e.used) continue;
  priceRows.push({ kind: e.sec ? 'menu' : 'holiday', pageId: e.pageId, page: e.g, section: e.sec, item: e.p.name, price: e.p.price, note: e.p.note || '', status: 'extra' });
}

// POS (CSV) holiday items not on the website.
const EXCLUDED_GROUPS = new Set(['valentines day', "mothers day", 'fathers day', 'graduation cookie']);
const normGroup = (s) => s.toLowerCase().replace(/[^a-z ]/g, '');
// Menu items also count with their section heading ("Apple" in Loaf → "Apple Loaf").
const knownNames = [...siteItems.map((i) => i.name), ...siteItems.filter((i) => i.section).map((i) => `${i.name} ${i.section}`), ...[...priceEntries.values()].map((e) => e.p.name), ...HOLIDAY_SECTIONS.flatMap((h) => (h.showcases || []).map((s) => s.heading))];
// CSV holiday group → price-list holiday id, for rows priced inside another entry's note.
const POS_GROUP_TO_HOLIDAY = { 'rosh hashanah': 'rosh-sukkot-simchat', 'rosh hashanah baskets': 'rosh-sukkot-simchat', sukkot: 'rosh-sukkot-simchat', chanukah: 'hanukkah', 'chanukah cookies': 'hanukkah', 'sufganiyot  latkes': 'hanukkah', purim: 'purim', 'mishloach manot': 'purim', shavuot: 'shavuot' };
// True when `text` shows price `p` as "$80", "$80.00", or inside a range like "$21.00–$26.00".
function textHasPrice(text, p) {
  const v = Number(p);
  const amounts = (s) => [...s.matchAll(/\$(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
  if (amounts(text).includes(v)) return true;
  return [...text.matchAll(/\$\d+(?:\.\d+)?\s*[–-]\s*\$\d+(?:\.\d+)?/g)].some((m) => { const [lo, hi] = amounts(m[0]); return v >= lo && v <= hi; });
}
// Covered when an entry in the matching holiday shows this exact price and shares a word (name or note), or the POS name is one word (e.g. "Fancy", "Sliced").
function coveredByNote(r) {
  const hid = POS_GROUP_TO_HOLIDAY[normGroup(r.group)];
  const h = hid && PRICE_HOLIDAYS.find((x) => x.id === hid);
  if (!h) return false;
  const toks = nameTokens(r.item);
  return h.items.some((p) => {
    const text = `${p.name} ${p.price} ${p.note || ''}`;
    if (!textHasPrice(text, r.price)) return false;
    const et = new Set(nameTokens(`${p.name} ${p.note || ''}`));
    return toks.length <= 1 || toks.some((t) => et.has(t));
  });
}
const posByGroup = new Map();
let posSkipped = 0;
for (const r of csvRows) {
  if (r.section !== 'Holidays') continue;
  if (!/^\d+(\.\d+)?$/.test(r.price) || nameTokens(r.item).join(' ') === 'regular') { posSkipped++; continue; }
  // Excluded (non-Jewish) groups are listed in full: their names would otherwise falsely match other holidays' items.
  if (!EXCLUDED_GROUPS.has(normGroup(r.group)) && (knownNames.some((n) => sameNameLoose(n, r.item)) || coveredByNote(r))) continue;
  if (!posByGroup.has(r.group)) posByGroup.set(r.group, []);
  posByGroup.get(r.group).push({ item: r.item, category: r.category, price: r.price });
}
const posGroups = [...posByGroup.entries()].map(([group, rows]) => ({ group, rows, excluded: EXCLUDED_GROUPS.has(normGroup(group)) }));
// Self-check: POS rows already on the price list (by spelling variant or note) must not be reported as missing.
assert.ok(textHasPrice('1/4 slab $80 · Bundt $21.00–$26.00', '24.00') && textHasPrice('$80', '80.00') && !textHasPrice('$8.50', '80.00'));
assert.ok(posGroups.some((g) => g.rows.some((r) => r.item === 'hat')), 'Graduation "hat" must stay reported');
for (const known of ['Individually packed hamentashen', 'Rectang gift box', 'AppleCupcakes', 'Boston cream', 'Ginger house', 'Sufganiyot/Jelly Donuts', '1/4 slab honey', 'Honey bundt  L', 'apple loaf']) {
  assert.ok(!posGroups.some((g) => g.rows.some((r) => r.item === known)), `POS row "${known}" is on the price list but reported missing`);
}

// Holiday photo folders with no site section and no POS group (e.g. Passover).
const csvHolidayGroups = [...new Set(csvRows.filter((r) => r.section === 'Holidays').map((r) => r.group.toLowerCase()))];
const notices = [];
const holidayDirs = readdirSync(resolve(PRODUCTS_DIR, 'holiday'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
for (const d of holidayDirs) {
  const hasSite = HOLIDAY_SECTIONS.some((h) => h.id === d);
  const hasCsv = csvHolidayGroups.some((g) => g.includes(d.toLowerCase()));
  if (!hasSite && !hasCsv) notices.push(`${d[0].toUpperCase() + d.slice(1)} has a photo folder (public/images/products/holiday/${d}) but no CSV rows and no site section.`);
}

// --- Tab 3: duplicate cards --------------------------------------------------

const cards = [];

// Site usage per file (items + heroes), for thumbnails/labels.
const usedByLabel = (file) => [
  ...(fileUsers.get(file) || []).map((i) => `${i.name} (${i.breadcrumb})`),
  ...(heroUsage.get(file) || []),
];

// a. photo duplicates (sha1 + dHash)
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { sharp = null; }
const imgInfo = [];
for (const f of imageFiles) {
  const buf = readFileSync(resolve(PRODUCTS_DIR, f));
  const info = { file: f, bytes: statSync(resolve(PRODUCTS_DIR, f)).size, sha1: createHash('sha1').update(buf).digest('hex'), w: 0, h: 0, hash: null };
  if (sharp) {
    try {
      const meta = await sharp(buf).metadata();
      info.w = meta.width || 0; info.h = meta.height || 0;
      const raw = await sharp(buf).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer();
      let bits = '';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += raw[y * 9 + x] > raw[y * 9 + x + 1] ? '1' : '0';
      info.hash = BigInt('0b' + bits);
      info.grey = await sharp(buf).greyscale().resize(16, 16, { fit: 'fill' }).raw().toBuffer();
    } catch { /* unreadable image: sha1 only */ }
  }
  imgInfo.push(info);
}
const popcount = (n) => n.toString(2).replace(/0/g, '').length;
function strongPair(a, b) {
  if (a.hash === null || b.hash === null || !a.grey || !b.grey || popcount(a.hash ^ b.hash) > HAMMING_MAX) return false;
  let d = 0;
  for (let k = 0; k < a.grey.length; k++) d += Math.abs(a.grey[k] - b.grey[k]);
  return d / a.grey.length <= MAD_MAX;
}
const strong = new Set(); // "i,j" pairs that passed both checks
const parent = imgInfo.map((_, i) => i);
const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
for (let i = 0; i < imgInfo.length; i++) {
  for (let j = i + 1; j < imgInfo.length; j++) {
    const a = imgInfo[i], b = imgInfo[j];
    if (a.sha1 === b.sha1 || strongPair(a, b)) { strong.add(i + ',' + j); parent[find(i)] = find(j); }
  }
}
const clusters = new Map();
imgInfo.forEach((info, i) => { const r = find(i); if (!clusters.has(r)) clusters.set(r, []); clusters.get(r).push(info); });
const photoClusters = [];
for (const members of clusters.values()) {
  if (members.length < 2) continue;
  members.sort((a, b) => a.file.localeCompare(b.file));
  const exact = new Set(members.map((m) => m.sha1)).size < members.length;
  const idx = members.map((m) => imgInfo.indexOf(m));
  let mixed = false; // some pair in the cluster did not pass both checks directly (linked only through others)
  for (let x = 0; x < idx.length; x++) for (let y = x + 1; y < idx.length; y++) {
    const [i, j] = idx[x] < idx[y] ? [idx[x], idx[y]] : [idx[y], idx[x]];
    if (!strong.has(i + ',' + j) && imgInfo[i].sha1 !== imgInfo[j].sha1) mixed = true;
  }
  const useCount = (m) => (fileUsers.get(m.file) || []).length;
  const best = [...members].sort((a, b) => useCount(b) - useCount(a) || (b.w * b.h) - (a.w * a.h) || b.bytes - a.bytes)[0];
  const used = useCount(best) > 0;
  const usedNames = new Set(members.flatMap((m) => (fileUsers.get(m.file) || []).map((u) => slugify(u.name))));
  const notDup = !exact && (mixed || usedNames.size > 1);
  const files = members.map((m) => m.file);
  photoClusters.push(files);
  cards.push({
    id: 'photo:' + files.join('+'),
    type: 'photo',
    title: `${members.length} similar photos${exact ? ' (includes exact copies)' : ''}`,
    images: members.map((m) => ({
      file: m.file, rel: relUrl(m.file), w: m.w, h: m.h, bytes: m.bytes, exact: members.filter((o) => o.sha1 === m.sha1).length > 1,
      usedBy: usedByLabel(m.file),
    })),
    suggest: { duplicate: notDup ? 'no' : 'yes', keep: notDup ? '__all__' : best.file },
    reason: notDup
      ? 'Not a duplicate: these look alike but are different products (or only linked through other photos). Keep all.'
      : used
      ? `Keep ${best.file}: it is the one a site item currently uses${members.filter((m) => useCount(m) > 0).length > 1 ? ' (several are in use; check before merging)' : ''}.`
      : `Keep ${best.file}: none is used by a site item, so the larger pixel area wins.`,
  });
}

// b. same item listed in more than one place
const byName = new Map();
for (const it of siteItems) {
  const k = nameTokens(it.name).join(' ');
  if (!k) continue;
  if (!byName.has(k)) byName.set(k, []);
  byName.get(k).push(it);
}
for (const [k, list] of [...byName.entries()].sort()) {
  if (new Set(list.map((i) => i.pageId)).size < 2) continue;
  cards.push({
    id: 'same:' + k,
    type: 'same',
    title: `"${list[0].name}" is listed in ${new Set(list.map((i) => i.pageId)).size} places`,
    places: list.map((i) => ({ where: i.breadcrumb, name: i.name, file: i.file, rel: i.exists ? i.photoRel : null })),
    suggest: { duplicate: 'no', keep: '' },
    reason: 'Intentional cross-listing — keep both (same product shown on each page it belongs to).',
  });
}

// c. price duplicates in the POS CSV
const csvByName = new Map();
for (const r of csvRows) {
  if (!/^\d+(\.\d+)?$/.test(r.price)) continue;
  const k = r.item.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
  if (!k || k === 'regular') continue;
  if (!csvByName.has(k)) csvByName.set(k, []);
  csvByName.get(k).push(r);
}
for (const [k, rows] of [...csvByName.entries()].sort()) {
  const locs = new Set(rows.map((r) => `${r.section}|${r.group}|${r.category}`));
  const prices = new Set(rows.map((r) => Number(r.price)));
  if (locs.size < 2 || prices.size < 2) continue;
  const low = Math.min(...prices);
  cards.push({
    id: 'price:' + k,
    type: 'price',
    title: `"${rows[0].item}" has ${prices.size} different prices in the POS`,
    rows: rows.map((r) => ({ section: r.section, group: r.group, category: r.category, item: r.item, price: Number(r.price).toFixed(2) })),
    suggest: { duplicate: 'yes', keep: '' },
    reason: `Use lower price, confirm: $${low.toFixed(2)}.`,
  });
}

// d. unused photos
const srcText = [];
(function readSrc(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = resolve(dir, e.name);
    if (e.isDirectory()) readSrc(p);
    else if (/\.(tsx?|jsx?|css|json|html|mjs)$/i.test(e.name)) srcText.push(readFileSync(p, 'utf-8'));
  }
})(resolve(ROOT, 'src'));
const srcBlob = srcText.join('\n');
const referenced = new Set([...photoMap.values(), ...heroUsage.keys()]);
const missingItemsAll = missing.filter((m) => m.reason).map((m) => ({ id: m.id, label: `${m.name} (${m.breadcrumb})`, toks: new Set(nameTokens(m.name)) }));
for (const info of imageFiles.map((f) => imgInfo.find((i) => i.file === f))) {
  const base = info.file.split('/').pop();
  if (referenced.has(info.file) || srcBlob.includes(base)) continue;
  const ft = fileTokens(info.file);
  let best = null, bestScore = 0;
  for (const m of missingItemsAll) {
    const hit = [...m.toks].filter((t) => ft.has(t)).length;
    if ((hit >= 2 || (hit >= 1 && m.toks.size === 1)) && hit > bestScore) { best = m; bestScore = hit; }
  }
  cards.push({
    id: 'unused:' + info.file,
    type: 'unused',
    title: `Unused photo: ${info.file}`,
    image: { file: info.file, rel: relUrl(info.file), w: info.w, h: info.h, bytes: info.bytes },
    suggest: { duplicate: '', keep: '', useFor: best ? best.id : 'discard' },
    reason: best ? `Could fill: ${best.label} (filename matches ${bestScore} word(s)).` : 'Not needed — leave.',
  });
}
const cardCounts = {};
for (const c of cards) cardCounts[c.type] = (cardCounts[c.type] || 0) + 1;

const DATA = {
  hasSharp: !!sharp,
  generated: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
  missing,
  priceRows,
  pos: { groups: posGroups, skipped: posSkipped, notices },
  cards,
  cardCounts,
  missingChoices: missing.map((m) => ({ id: m.id, label: `${m.name} (${m.breadcrumb})` })),
  siteItemCount: siteItems.length,
};

// --- HTML --------------------------------------------------------------------
// Client CSS/JS live in String.raw templates: no backticks or dollar-brace inside
// them, and backslashes pass through untouched.

const CSS = String.raw`
  :root { --gold:#b8902f; --ink:#1c1a17; --paper:#faf7f0; --line:#e7dec8; --muted:#6f6757;
          --good:#2e7d4f; --warn:#9a6a12; --bad:#c0392b; --info:#2b6cb0; }
  * { box-sizing: border-box; }
  body { margin:0; font:15px/1.5 -apple-system,"Segoe UI",Roboto,sans-serif; color:var(--ink); background:var(--paper); }
  :focus-visible { outline:3px solid var(--info); outline-offset:2px; }
  header { padding:16px 20px 0; border-bottom:2px solid var(--gold); background:#fff; position:sticky; top:0; z-index:5; }
  header h1 { margin:0; font:600 20px/1.2 Georgia,"Times New Roman",serif; }
  header h1 span { color:var(--gold); }
  .sub { color:var(--muted); font-size:12.5px; margin-top:4px; }
  code { background:#f3eedd; padding:1px 5px; border-radius:4px; font-size:12.5px; }
  [role=tablist] { display:flex; gap:4px; margin-top:12px; overflow-x:auto; }
  [role=tab] { padding:9px 14px; border:1px solid var(--line); border-bottom:0; border-radius:8px 8px 0 0;
               background:#f6f1e2; cursor:pointer; font:600 14px/1.2 inherit; color:var(--muted); white-space:nowrap; }
  [role=tab][aria-selected=true] { background:var(--paper); color:var(--ink); border-color:var(--gold); margin-bottom:-2px; }
  [role=tab] .n { display:inline-block; min-width:22px; padding:1px 7px; margin-left:6px; border-radius:999px;
                  background:var(--gold); color:#fff; font-size:12px; text-align:center; }
  main { padding:18px 20px 80px; max-width:1200px; margin:0 auto; }
  h2 { font:600 20px/1.2 Georgia,serif; margin:22px 0 8px; }
  h3 { font:600 16px/1.3 Georgia,serif; margin:20px 0 6px; }
  .toolbar { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:8px 0 14px; }
  button.act { padding:8px 12px; border:1px solid var(--gold); background:#fff; color:var(--ink); border-radius:8px;
               cursor:pointer; font:600 13px/1 inherit; }
  button.act:hover { background:#fdf6e3; }
  select, textarea, input[type=text] { font:14px/1.4 inherit; border:1px solid var(--line); border-radius:8px; padding:7px 9px; background:#fff; max-width:100%; }
  textarea { width:100%; min-height:60px; resize:vertical; }
  .chips { display:flex; gap:8px; flex-wrap:wrap; margin:8px 0; }
  .chip { padding:4px 11px; border-radius:999px; font-size:12.5px; font-weight:600; border:1px solid var(--line); background:#fff; }
  .banner { padding:10px 14px; border-radius:8px; margin:10px 0; background:#fdf2dc; border:1px solid #f1dca6; color:var(--warn); font-size:13.5px; }
  .banner.info { background:#e8f0fa; border-color:#bcd2ee; color:var(--info); }
  .tablewrap { overflow-x:auto; border:1px solid var(--line); border-radius:10px; background:#fff; }
  table { border-collapse:collapse; width:100%; font-size:13.5px; }
  th, td { text-align:left; padding:7px 10px; border-bottom:1px solid var(--line); vertical-align:middle; }
  th { background:#f6f1e2; font-size:12px; text-transform:uppercase; letter-spacing:.4px; color:var(--muted); white-space:nowrap; }
  tr:last-child td { border-bottom:0; }
  .th { width:56px; height:56px; object-fit:cover; border-radius:6px; border:1px solid var(--line); background:#f3f3f3; display:block; }
  .th.none { display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:11px; text-align:center; }
  .mono { font-family:ui-monospace,Consolas,monospace; font-size:12px; color:#5a5444; word-break:break-all; }
  .crumb { color:var(--muted); font-size:12.5px; }
  .badge { display:inline-block; padding:2px 9px; border-radius:999px; font-size:12px; font-weight:600; border:1px solid transparent; white-space:nowrap; }
  .b-ok { background:#e6f4ec; color:var(--good); border-color:#bfe3cd; }
  .b-bad { background:#fbe9e7; color:var(--bad); border-color:#f3c4bd; }
  .b-warn { background:#fdf2dc; color:var(--warn); border-color:#f1dca6; }
  .b-info { background:#e8f0fa; color:var(--info); border-color:#bcd2ee; }
  .b-mute { background:#eee9db; color:var(--muted); }
  .pagehead .badge { white-space:normal; }
  .pagehead { font:700 12px/1 inherit; text-transform:uppercase; letter-spacing:.7px; color:var(--gold); margin:22px 0 6px; }
  .excluded { opacity:.75; }
  .cards { display:grid; gap:14px; }
  .card { min-width:0; overflow-wrap:anywhere; border:1px solid var(--line); border-radius:12px; background:#fff; padding:14px 16px; }
  .card h3 { margin:6px 0 4px; }
  .card .suggest { background:#fbf5e0; border-left:3px solid var(--gold); padding:6px 10px; margin:8px 0; font-size:13.5px; }
  .imgs { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr)); gap:10px; margin:8px 0; }
  .imgopt { min-width:0; border:1px solid var(--line); border-radius:10px; padding:8px; display:block; cursor:pointer; }
  .imgopt:has(input:checked) { border-color:var(--gold); background:#fdf9ec; }
  .imgopt img { width:100%; height:140px; object-fit:contain; background:#f3f3f3; border-radius:6px; display:block; margin-bottom:6px; }
  .imgopt .meta { font-size:12px; color:var(--muted); }
  .imgopt ul { margin:4px 0 0; padding-left:16px; font-size:12px; }
  fieldset { border:0; padding:0; margin:10px 0 0; }
  legend { font-weight:600; font-size:13px; padding:0; margin-bottom:4px; }
  .radios { display:flex; gap:14px; flex-wrap:wrap; }
  .radios label { display:inline-flex; align-items:center; gap:6px; }
  .sug { font-size:11px; font-weight:700; color:var(--gold); text-transform:uppercase; letter-spacing:.4px; }
  .field { margin-top:10px; }
  .field > label { display:block; font-weight:600; font-size:13px; margin-bottom:4px; }
  .muted { color:var(--muted); }
  footer { padding:10px 20px; color:var(--muted); font-size:11.5px; border-top:1px solid var(--line); background:#fff; }
  .hidden { display:none !important; }
  @media (max-width:600px) { main { padding:14px 12px 80px; } header { padding:12px 12px 0; } }
  @media (prefers-reduced-motion:reduce) { * { transition:none !important; animation:none !important; } }
`;

const JS = String.raw`
var D = __DATA__;
var STORE_KEY = "grodz-launch-review-v1";
function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function $(id){ return document.getElementById(id); }
function kb(n){ return n >= 1048576 ? (n/1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n/1024)) + " KB"; }
function thumb(rel){ return rel ? '<img class="th" loading="lazy" src="'+esc(rel)+'" alt="">' : '<span class="th none">no image</span>'; }
function badge(cls, text){ return '<span class="badge '+cls+'">'+esc(text)+'</span>'; }

// Images that fail to load are replaced with a text note.
document.addEventListener("error", function(e){
  var t = e.target;
  if (t && t.tagName === "IMG"){ var s = document.createElement("span"); s.className = "th none"; s.textContent = "not found"; t.replaceWith(s); }
}, true);

function copyText(text){
  function fallback(){
    var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch(e){}
    document.body.removeChild(ta);
    if (ok) alert("Copied to clipboard."); else prompt("Copy this list:", text);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function(){ alert("Copied to clipboard."); }, fallback);
  else fallback();
}
function download(name, text, type){
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], {type: type}));
  a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
}

// ---------- Tab 1: missing photos ----------
function renderMissing(){
  var counts = {};
  D.missing.forEach(function(m){ var k = m.reason.split(":")[0].split(" (")[0]; counts[k] = (counts[k]||0) + 1; });
  var h = '<h2>Missing photos</h2><div class="chips"><span class="chip">'+D.missing.length+' of '+D.siteItemCount+' site items need a photo</span>';
  Object.keys(counts).forEach(function(k){ h += '<span class="chip">'+esc(k)+': '+counts[k]+'</span>'; });
  h += '</div><div class="toolbar"><button type="button" class="act" id="copyMissing">Copy list for photographer</button></div>';
  if (!D.missing.length){ $("p-missing").innerHTML = h + '<p>Every item has a real photo.</p>'; return; }
  h += '<div class="tablewrap"><table><thead><tr><th>Photo</th><th>Item</th><th>Where</th><th>Reason</th></tr></thead><tbody>';
  D.missing.forEach(function(m){
    h += '<tr><td>'+thumb(m.photoRel)+'</td><td><strong>'+esc(m.name)+'</strong></td><td class="crumb">'+esc(m.breadcrumb)+
      '</td><td>'+badge(/^Stand-in/.test(m.reason) ? "b-warn" : "b-bad", m.reason)+(m.file ? '<div class="mono">'+esc(m.file)+'</div>' : '')+'</td></tr>';
  });
  $("p-missing").innerHTML = h + '</tbody></table></div>';
  $("copyMissing").onclick = function(){
    var by = {}, order = [];
    D.missing.forEach(function(m){ if (!by[m.page]){ by[m.page] = []; order.push(m.page); } by[m.page].push(m); });
    var lines = ["Grodzinski Bakery - photos needed", ""];
    order.forEach(function(p){
      lines.push(p);
      by[p].forEach(function(m){ lines.push("- " + m.name + (m.breadcrumb.split(" › ").length > 2 ? " [" + m.breadcrumb.split(" › ").slice(2).join(" > ") + "]" : "") + " (" + m.reason + ")"); });
      lines.push("");
    });
    copyText(lines.join("\n"));
  };
}

// ---------- Tab 2: price list ----------
var STATUS = {
  ok:{cls:"b-ok",t:"OK"}, noprice:{cls:"b-bad",t:"No price"}, ask:{cls:"b-warn",t:"Ask in store"},
  unmatched:{cls:"b-bad",t:"Not in price list"}, extra:{cls:"b-info",t:"Extra (price list only)"}
};
function priceCounts(){
  var c = {ok:0,noprice:0,ask:0,unmatched:0,extra:0};
  D.priceRows.forEach(function(r){ c[r.status]++; });
  return c;
}
function renderPrices(){
  var c = priceCounts(), onlyFlag = $("p-price").dataset.flagged === "1";
  var h = '<h2>Price list</h2><div class="chips">'+
    '<span class="chip">OK: '+c.ok+'</span><span class="chip">No price: '+c.noprice+'</span><span class="chip">Ask in store: '+c.ask+
    '</span><span class="chip">Not in price list: '+c.unmatched+'</span><span class="chip">Extra: '+c.extra+'</span></div>'+
    '<div class="toolbar"><button type="button" class="act" id="dlCsv">Download CSV</button>'+
    '<label><input type="checkbox" id="onlyFlag"'+(onlyFlag?" checked":"")+'> Show only flagged rows</label></div>';
  var pages = [], seen = {};
  D.priceRows.forEach(function(r){ var k = r.kind + "|" + r.pageId; if (!seen[k]){ seen[k] = {kind:r.kind, page:r.page, rows:[]}; pages.push(seen[k]); } seen[k].rows.push(r); });
  [["menu","Menu"],["holiday","Holidays"]].forEach(function(sc){
    h += '<h3>'+sc[1]+'</h3>';
    pages.filter(function(p){ return p.kind === sc[0]; }).forEach(function(p){
      var rows = p.rows.filter(function(r){ return !onlyFlag || r.status !== "ok"; });
      if (!rows.length) return;
      h += '<div class="pagehead">'+esc(p.page)+'</div><div class="tablewrap"><table><thead><tr><th>Section</th><th>Item</th><th>Price</th><th>Note</th><th>Status</th></tr></thead><tbody>';
      rows.forEach(function(r){
        h += '<tr><td class="crumb">'+esc(r.section || "—")+'</td><td>'+esc(r.item)+'</td><td>'+esc(r.price || "—")+'</td><td class="crumb">'+esc(r.note)+'</td><td>'+badge(STATUS[r.status].cls, STATUS[r.status].t)+'</td></tr>';
      });
      h += '</tbody></table></div>';
    });
  });
  h += '<h2>POS holiday items not on the website</h2>';
  h += '<p class="muted">From grodzinski_products.csv (Section = Holidays). Skipped '+D.pos.skipped+' "Regular" / variable-price rows.</p>';
  D.pos.notices.forEach(function(n){ h += '<div class="banner info">'+esc(n)+'</div>'; });
  D.pos.groups.forEach(function(g){
    h += '<div class="pagehead'+(g.excluded?' excluded':'')+'">'+esc(g.group)+' ('+g.rows.length+')'+
      (g.excluded ? ' &middot; '+badge("b-mute","Excluded — client decision May 19 2026: Jewish holidays only") : '')+'</div>'+
      '<div class="tablewrap'+(g.excluded?' excluded':'')+'"><table><thead><tr><th>Item</th><th>Category</th><th>Price</th></tr></thead><tbody>';
    g.rows.forEach(function(r){ h += '<tr><td>'+esc(r.item)+'</td><td class="crumb">'+esc(r.category)+'</td><td>$'+esc(r.price)+'</td></tr>'; });
    h += '</tbody></table></div>';
  });
  $("p-price").innerHTML = h;
  $("onlyFlag").onchange = function(){ $("p-price").dataset.flagged = this.checked ? "1" : "0"; renderPrices(); $("onlyFlag").focus(); };
  $("dlCsv").onclick = function(){
    function q(v){ return '"' + String(v == null ? "" : v).replace(/"/g,'""') + '"'; }
    var lines = [["page","section","item","price","note","status"].map(q).join(",")];
    D.priceRows.forEach(function(r){ lines.push([r.page, r.section, r.item, r.price, r.note, STATUS[r.status].t].map(q).join(",")); });
    download("grodzinski-price-list-review.csv", "\uFEFF" + lines.join("\r\n"), "text/csv");
  };
}

// ---------- Tab 3: duplicates ----------
var decisions = (function(){ try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch(e){ return {}; } })();
function persist(){ try { localStorage.setItem(STORE_KEY, JSON.stringify(decisions)); } catch(e){} }
function eff(c){
  var s = decisions[c.id] || {};
  return {
    duplicate: s.duplicate != null ? s.duplicate : c.suggest.duplicate,
    keep: s.keep != null ? s.keep : c.suggest.keep,
    useFor: s.useFor != null ? s.useFor : (c.suggest.useFor || ""),
    notes: s.notes || ""
  };
}
var TYPE_LABEL = { photo:"Duplicate photos", same:"Same item, several places", price:"Price conflicts", unused:"Unused photos" };
function radio(name, value, label, checked, suggested){
  return '<label><input type="radio" name="'+name+'" value="'+esc(value)+'"'+(checked?" checked":"")+'> '+label+
    (suggested ? ' <span class="sug">Suggested</span>' : '')+'</label>';
}
function cardBody(c){
  var h = "";
  if (c.type === "photo"){
    h += '<fieldset data-field="keep"><legend>Keep which photo?</legend><div class="imgs">';
    c.images.forEach(function(im){
      h += '<label class="imgopt"><img loading="lazy" src="'+esc(im.rel)+'" alt="">'+
        '<input type="radio" name="keep-@@" value="'+esc(im.file)+'"> <span class="mono">'+esc(im.file)+'</span>'+
        (c.suggest.keep === im.file ? ' <span class="sug">Suggested</span>' : '')+
        '<div class="meta">'+(im.w ? im.w+' × '+im.h+' px · ' : '')+kb(im.bytes)+(im.exact ? ' · exact copy exists' : '')+'</div>'+
        '<ul>'+(im.usedBy.length ? im.usedBy.map(function(u){ return '<li>'+esc(u)+'</li>'; }).join("") : '<li class="muted">Not used by any site item</li>')+'</ul></label>';
    });
    h += '</div><div class="radios">'+radio("keep-@@","__all__","Keep all",false,false)+'</div></fieldset>';
  } else if (c.type === "same"){
    h += '<div class="tablewrap"><table><thead><tr><th>Photo</th><th>Where</th><th>File</th></tr></thead><tbody>';
    c.places.forEach(function(p){ h += '<tr><td>'+thumb(p.rel)+'</td><td>'+esc(p.where)+'</td><td class="mono">'+esc(p.file || "none")+'</td></tr>'; });
    h += '</tbody></table></div>';
  } else if (c.type === "price"){
    h += '<div class="tablewrap"><table><thead><tr><th>Section</th><th>Group</th><th>Category</th><th>Item</th><th>Price</th></tr></thead><tbody>';
    c.rows.forEach(function(r){ h += '<tr><td>'+esc(r.section)+'</td><td>'+esc(r.group)+'</td><td>'+esc(r.category)+'</td><td>'+esc(r.item)+'</td><td>$'+esc(r.price)+'</td></tr>'; });
    h += '</tbody></table></div>';
  } else {
    var im = c.image;
    h += '<div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap"><img class="th" style="width:140px;height:140px;object-fit:contain" loading="lazy" src="'+esc(im.rel)+'" alt="">'+
      '<div class="meta">'+(im.w ? im.w+' × '+im.h+' px · ' : '')+kb(im.bytes)+'</div></div>';
    h += '<div class="field"><label for="use-@@">Use for item…</label><select id="use-@@" data-field="useFor"><option value="">(undecided)</option><option value="discard">Discard</option>';
    D.missingChoices.forEach(function(m){ h += '<option value="'+esc(m.id)+'">'+esc(m.label)+'</option>'; });
    h += '</select>'+(c.suggest.useFor ? ' <span class="sug">Suggested: '+esc(c.suggest.useFor === "discard" ? "Discard" : "item above")+'</span>' : '')+'</div>';
  }
  if (c.type !== "unused"){
    h += '<fieldset data-field="duplicate"><legend>Is this a duplicate?</legend><div class="radios">'+
      radio("dup-@@","yes","Yes",false,c.suggest.duplicate==="yes")+radio("dup-@@","no","No",false,c.suggest.duplicate==="no")+'</div></fieldset>';
  }
  h += '<div class="field"><label for="notes-@@">Notes</label><textarea id="notes-@@" data-field="notes"></textarea></div>';
  return h;
}
function renderCards(){
  var filter = $("typeFilter") ? $("typeFilter").value : "all";
  var h = "";
  D.cards.forEach(function(c, i){
    if (filter !== "all" && c.type !== filter) return;
    h += '<section class="card" data-idx="'+i+'" aria-label="'+esc(c.title)+'">'+badge("b-info", TYPE_LABEL[c.type])+
      '<h3>'+esc(c.title)+'</h3><div class="suggest"><strong>Suggestion:</strong> '+esc(c.reason)+'</div>'+
      cardBody(c).replace(/@@/g, i)+'</section>';
  });
  $("cards").innerHTML = h || '<p>No cards.</p>';
  // restore effective values
  D.cards.forEach(function(c, i){
    var root = $("cards").querySelector('[data-idx="'+i+'"]'); if (!root) return;
    var e = eff(c);
    var d = root.querySelectorAll('input[name="dup-'+i+'"]'); d.forEach(function(r){ r.checked = r.value === e.duplicate; });
    var k = root.querySelectorAll('input[name="keep-'+i+'"]'); k.forEach(function(r){ r.checked = r.value === e.keep; });
    var u = root.querySelector('select[data-field=useFor]'); if (u) u.value = e.useFor;
    var n = root.querySelector('textarea'); if (n) n.value = e.notes;
  });
  var touched = Object.keys(decisions).length;
  $("decCount").textContent = touched + " of " + D.cards.length + " cards changed by you (the rest show the suggestion)";
}
function setField(idx, field, value){
  var c = D.cards[idx]; if (!c) return;
  var s = decisions[c.id] || (decisions[c.id] = {});
  s[field] = value; persist();
  $("decCount").textContent = Object.keys(decisions).length + " of " + D.cards.length + " cards changed by you (the rest show the suggestion)";
}
function renderDupes(){
  var h = '<h2>Duplicates</h2>';
  if (!D.hasSharp) h += '<div class="banner">sharp could not be loaded, so only exact copies (same SHA-1) were detected; look-alike photos are not listed.</div>';
  h += '<div class="chips">'; Object.keys(TYPE_LABEL).forEach(function(t){ h += '<span class="chip">'+TYPE_LABEL[t]+': '+(D.cardCounts[t]||0)+'</span>'; }); h += '</div>';
  h += '<div class="toolbar"><label for="typeFilter">Show</label><select id="typeFilter"><option value="all">All cards</option>';
  Object.keys(TYPE_LABEL).forEach(function(t){ h += '<option value="'+t+'">'+TYPE_LABEL[t]+'</option>'; });
  h += '</select><button type="button" class="act" id="expBtn">Export decisions</button><button type="button" class="act" id="impBtn">Import decisions</button>'+
    '<button type="button" class="act" id="resetBtn">Reset</button><input type="file" id="impFile" accept="application/json" class="hidden" aria-label="Import decisions file"></div>'+
    '<p class="muted" id="decCount" aria-live="polite"></p><div class="cards" id="cards"></div>';
  $("p-dupes").innerHTML = h;
  $("typeFilter").onchange = renderCards;
  $("expBtn").onclick = function(){
    var out = {};
    D.cards.forEach(function(c){ var e = eff(c); e.confirmed = !!decisions[c.id]; out[c.id] = e; });
    download("launch-review-decisions.json", JSON.stringify({generatedAt: new Date().toISOString(), decisions: out}, null, 2), "application/json");
  };
  $("impBtn").onclick = function(){ $("impFile").click(); };
  $("impFile").onchange = function(ev){
    var f = ev.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function(){
      try {
        var inc = JSON.parse(r.result).decisions, n = 0, ids = {};
        D.cards.forEach(function(c){ ids[c.id] = 1; });
        if (!inc || typeof inc !== "object") throw new Error("no decisions object");
        Object.keys(inc).forEach(function(k){
          if (!ids[k]) return;
          var v = inc[k]; if (v.confirmed === false) return;
          decisions[k] = { duplicate: v.duplicate, keep: v.keep, useFor: v.useFor, notes: v.notes || "" }; n++;
        });
        persist(); renderCards(); alert("Imported " + n + " decision(s).");
      } catch(err){ alert("Could not read that file: " + err.message); }
    };
    r.readAsText(f); ev.target.value = "";
  };
  $("resetBtn").onclick = function(){
    if (confirm("Clear all your decisions on this browser and go back to the suggestions?")){ decisions = {}; persist(); renderCards(); }
  };
  var cardsEl = $("cards");
  cardsEl.addEventListener("change", function(e){
    var root = e.target.closest(".card"); if (!root) return;
    var idx = Number(root.dataset.idx), t = e.target;
    if (t.type === "radio") setField(idx, t.name.indexOf("dup-") === 0 ? "duplicate" : "keep", t.value);
    else if (t.tagName === "SELECT") setField(idx, "useFor", t.value);
  });
  cardsEl.addEventListener("input", function(e){
    var root = e.target.closest(".card");
    if (root && e.target.tagName === "TEXTAREA") setField(Number(root.dataset.idx), "notes", e.target.value);
  });
  renderCards();
}

// ---------- Tabs ----------
var TABS = ["missing","price","dupes"];
function selectTab(name, focus){
  TABS.forEach(function(t){
    var on = t === name;
    $("t-"+t).setAttribute("aria-selected", on); $("t-"+t).tabIndex = on ? 0 : -1;
    $("p-"+t).classList.toggle("hidden", !on);
    if (on && focus) $("t-"+t).focus();
  });
}
TABS.forEach(function(t, i){
  $("t-"+t).onclick = function(){ selectTab(t); };
  $("t-"+t).onkeydown = function(e){
    var j = e.key === "ArrowRight" ? (i+1)%3 : e.key === "ArrowLeft" ? (i+2)%3 : e.key === "Home" ? 0 : e.key === "End" ? 2 : -1;
    if (j >= 0){ e.preventDefault(); selectTab(TABS[j], true); }
  };
});

var pc = priceCounts();
$("n-missing").textContent = D.missing.length;
$("n-price").textContent = pc.noprice + pc.ask + pc.unmatched + pc.extra;
$("n-dupes").textContent = D.cards.length;
$("generated").textContent = D.generated;
renderMissing(); renderPrices(); renderDupes();
selectTab("missing");
`;

const generatedHint = 'npm run launch-review';
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Grodzinski — Website Launch Review</title>
<style>${CSS}</style>
</head>
<body>
<header>
  <h1><span>Grodzinski</span> — Website Launch Review</h1>
  <div class="sub">Generated <span id="generated"></span> · regenerate with <code>${generatedHint}</code></div>
  <div role="tablist" aria-label="Launch review sections">
    <button type="button" role="tab" id="t-missing" aria-controls="p-missing" aria-selected="true">Missing photos <span class="n" id="n-missing"></span></button>
    <button type="button" role="tab" id="t-price" aria-controls="p-price" aria-selected="false" tabindex="-1">Price list <span class="n" id="n-price"></span></button>
    <button type="button" role="tab" id="t-dupes" aria-controls="p-dupes" aria-selected="false" tabindex="-1">Duplicates <span class="n" id="n-dupes"></span></button>
  </div>
</header>
<main>
  <div role="tabpanel" tabindex="0" id="p-missing" aria-labelledby="t-missing"></div>
  <div role="tabpanel" tabindex="0" id="p-price" aria-labelledby="t-price" class="hidden"></div>
  <div role="tabpanel" tabindex="0" id="p-dupes" aria-labelledby="t-dupes" class="hidden"></div>
</main>
<footer>Open this file by double-clicking it. Decisions are saved in this browser only; use Export to share and Import to restore. Price badge counts flagged rows (no price, ask in store, not matched, extras).</footer>
<script>${JS.replace('__DATA__', () => JSON.stringify(DATA).replace(/</g, '\\u003c'))}</script>
</body>
</html>`;

writeFileSync(OUT_PATH, html, 'utf-8');

const pc = { ok: 0, noprice: 0, ask: 0, unmatched: 0, extra: 0 };
for (const r of priceRows) pc[r.status]++;
console.log('launch-review.html generated.');
console.log(`  Site items: ${siteItems.length}  |  Missing photos: ${missing.length}`);
console.log(`  Price rows: ok ${pc.ok}, no price ${pc.noprice}, ask ${pc.ask}, unmatched ${pc.unmatched}, extra ${pc.extra}; POS-only groups: ${posGroups.length}`);
console.log(`  Duplicate cards: ${cards.length} (${Object.entries(cardCounts).map(([k, v]) => `${k} ${v}`).join(', ')})${sharp ? '' : ' [sharp unavailable: sha1 only]'}`);
console.log('  Output: ' + OUT_PATH);

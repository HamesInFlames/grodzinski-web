// Generate the small copies (192px and 640px wide) of every photo that
// src/lib/images.ts asks for. Run after adding or replacing a photo:
//
//   npm run images
//
// Output: public/images/sized/<width>/<same path as the source>. Existing
// copies newer than their source are skipped, and stale ones are removed.
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const OUT = join(PUBLIC, 'images/sized');
const WIDTHS = [192, 640];
const SOURCES = ['gallery', 'images/home', 'images/products'];

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.webp') ? [join(dir, e.name)] : [],
  );

const files = SOURCES.flatMap((s) => walk(join(PUBLIC, s)));
const wanted = new Set();
let made = 0;

for (const file of files) {
  for (const width of WIDTHS) {
    const out = join(OUT, String(width), relative(PUBLIC, file));
    wanted.add(out);
    if (existsSync(out) && statSync(out).mtimeMs >= statSync(file).mtimeMs) continue;
    mkdirSync(dirname(out), { recursive: true });
    await sharp(file).resize({ width, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(out);
    made += 1;
  }
}

let removed = 0;
if (existsSync(OUT)) {
  for (const f of walk(OUT)) if (!wanted.has(f)) { rmSync(f); removed += 1; }
}
console.log(`images: ${files.length} photos, ${made} copies written, ${removed} stale removed`);

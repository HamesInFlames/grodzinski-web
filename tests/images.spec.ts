import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';

const PUBLIC = join(process.cwd(), 'public');

test('every photo has its small copies (run `npm run images`)', () => {
  const missing: string[] = [];
  for (const dir of ['gallery', 'images/home', 'images/products']) {
    for (const f of readdirSync(join(PUBLIC, dir), { recursive: true }) as string[]) {
      if (!f.endsWith('.webp')) continue;
      for (const w of ['192', '640']) {
        const copy = join('images/sized', w, dir, f);
        if (!existsSync(join(PUBLIC, copy))) missing.push(copy);
      }
    }
  }
  expect(missing).toEqual([]);
});

test('photos fall back to the full size when a small copy is missing', async ({ page }) => {
  await page.route('**/images/sized/**', (r) => r.fulfill({ status: 404 }));
  await page.goto('/menu/breads', { waitUntil: 'networkidle' });
  const thumb = page.locator('.product-showcase__option-image').first();
  await expect(thumb).toHaveAttribute('src', /^\/images\/products\//);
  await expect
    .poll(() => thumb.evaluate((i: HTMLImageElement) => i.naturalWidth))
    .toBeGreaterThan(0);
  await expect(page.locator('.is-placeholder')).toHaveCount(0);
});

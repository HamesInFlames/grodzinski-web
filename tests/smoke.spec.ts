import { test, expect } from '@playwright/test';

const ROUTES = [
  { path: '/', name: 'home' },
  { path: '/menu', name: 'menu' },
  { path: '/menu/breads', name: 'menu-breads' },
  { path: '/menu/challah-bilkas', name: 'menu-challah-bilkas' },
  { path: '/menu/cakes-loaf', name: 'menu-cakes-loaf' },
  { path: '/menu/cookies-sweets', name: 'menu-cookies-sweets' },
  { path: '/menu/danishes-babkas', name: 'menu-danishes-babkas' },
  { path: '/menu/pies', name: 'menu-pies' },
  { path: '/holidays', name: 'holidays-hub' },
  { path: '/holidays/rosh-sukkot-simchat', name: 'holidays-rosh-sukkot-simchat' },
  { path: '/holidays/yom-kippur', name: 'holidays-yom-kippur' },
  { path: '/holidays/hanukkah', name: 'holidays-hanukkah' },
  { path: '/holidays/purim', name: 'holidays-purim' },
  { path: '/holidays/shavuot', name: 'holidays-shavuot' },
  { path: '/holidays/celebration', name: 'holidays-celebration' },
  { path: '/gallery', name: 'gallery' },
  { path: '/catering', name: 'catering' },
  { path: '/about', name: 'about' },
  { path: '/visit', name: 'visit' },
  { path: '/price-list', name: 'price-list' },
  { path: '/privacy', name: 'privacy' },
];

for (const route of ROUTES) {
  test(`smoke: ${route.name} (${route.path})`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));

    const response = await page.goto(route.path, { waitUntil: 'networkidle' });
    expect(response?.status(), `${route.path} status`).toBe(200);

    const h1s = await page.locator('h1').count();
    expect.soft(h1s, `${route.path} h1 count`).toBe(1);

    // Unknown menu/holiday slugs still return 200 with a "not found" h1.
    const h1Text = (await page.locator('h1').first().textContent()) ?? '';
    expect.soft(h1Text, `${route.path} rendered a not-found page`).not.toMatch(/not found/i);

    expect.soft(consoleErrors, `${route.path} console errors`).toEqual([]);
  });
}

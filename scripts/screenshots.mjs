// Captures de la landing, prises sur l'espace démo : node scripts/screenshots.mjs [url]
// Par défaut http://localhost:5173 (npm run dev). Écrit dans apps/web/public/screens/.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:5173';
const out = join(dirname(fileURLToPath(import.meta.url)), '../apps/web/public/screens');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

async function session(theme) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => localStorage.setItem('booky-theme', t), theme);
  const page = await ctx.newPage();
  return page;
}

const hideBanner = (page) =>
  page.evaluate(() => {
    for (const el of document.querySelectorAll('[data-demo-banner]')) el.style.display = 'none';
  });

async function shot(page, name) {
  await hideBanner(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, `${name}.png`) });
  console.log('✓', name);
}

async function openDemo(page) {
  await page.goto(`${base}/demo/graphe`);
  await page.locator('[aria-label^="Scène :"]').first().waitFor();
}

async function openChapter(page, title) {
  await page.goto(`${base}/demo`);
  await page.getByRole('complementary', { name: 'Navigation du projet' }).getByRole('link', { name: title }).click();
  await page.waitForURL('**/demo/d/**');
  await page.locator('.ProseMirror').waitFor();
}

const light = await session('light');
await openDemo(light);
await shot(light, 'graphe');

const slider = light.getByRole('slider').first();
await slider.focus();
for (let i = 0; i < 3; i++) await light.keyboard.press('ArrowRight');
await shot(light, 'curseur');

await openChapter(light, 'Retrouvailles au port');
await light.keyboard.press('Meta+j');
await light.waitForTimeout(400);
await light.keyboard.press('Escape');
await light
  .getByText('Vocabulaire')
  .last()
  .click()
  .catch(() => {});
await shot(light, 'recherches');

await openChapter(light, 'L’enterrement');
await light.getByRole('button', { name: /Mode focus/ }).click();
await light.waitForTimeout(600);
await shot(light, 'focus');
await light.keyboard.press('Escape');

await light.getByRole('button', { name: /Historique/ }).click();
await light.waitForTimeout(600);
await light.getByRole('tab', { name: 'Versions' }).click();
await light.locator('[data-version-item]').nth(1).click();
await shot(light, 'historique');

const dark = await session('dark');
await openDemo(dark);
await shot(dark, 'sombre');

await browser.close();

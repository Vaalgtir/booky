// Captures de la landing, prises sur l'espace démo : node scripts/screenshots.mjs [url]
// Par défaut http://localhost:5173 (npm run dev). Écrit dans apps/web/public/screens/.
// Chaque capture est recadrée sur la fonctionnalité montrée, en 2x, en clair et en sombre :
// <nom>-light.jpg et <nom>-dark.jpg.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:5173';
const out = join(dirname(fileURLToPath(import.meta.url)), '../apps/web/public/screens');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

async function session(theme, viewport = { width: 1280, height: 800 }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  await ctx.addInitScript((t) => {
    localStorage.setItem('booky-theme', t);
    localStorage.setItem('booky-side-w', '256');
  }, theme);
  return ctx.newPage();
}

/** Masque le bandeau de démo (la page se remet en page sans lui). */
async function clean(page) {
  await page.addStyleTag({
    content: '[data-demo-banner]{display:none!important} *{caret-color:transparent!important}',
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

async function shot(page, name, theme, target) {
  const path = join(out, `${name}-${theme}.jpg`);
  const opts = { path, type: 'jpeg', quality: 86 };
  if (!target) await page.screenshot(opts);
  else if ('x' in target) await page.screenshot({ ...opts, clip: target });
  else await target.screenshot(opts);
  console.log('✓', `${name}-${theme}`);
}

const box = async (loc) => {
  const b = await loc.boundingBox();
  if (!b) throw new Error('élément introuvable');
  return b;
};

async function openDoc(page, title) {
  await page.goto(`${base}/demo`);
  await page
    .getByRole('complementary', { name: 'Navigation du projet' })
    .getByRole('link', { name: title })
    .click();
  await page.waitForURL('**/demo/d/**');
  await page.locator('.ProseMirror').waitFor();
  await clean(page);
}

/** Sélectionne les `n` premiers caractères du paragraphe `i` du texte. */
async function select(page, i, n, skip = 0) {
  await page.evaluate(
    ([i, n, skip]) => {
      const p = document.querySelectorAll('.ProseMirror p')[i];
      const t = document.createTreeWalker(p, NodeFilter.SHOW_TEXT).nextNode();
      const r = document.createRange();
      r.setStart(t, skip);
      r.setEnd(t, Math.min(skip + n, t.textContent.length));
      getSelection().removeAllRanges();
      getSelection().addRange(r);
    },
    [i, n, skip],
  );
  await page.waitForTimeout(350);
}
const menu = (page) => page.getByRole('toolbar', { name: 'Mise en forme de la sélection' });

async function comment(page, i, n, skip, body) {
  await select(page, i, n, skip);
  await menu(page).getByRole('button', { name: 'Commenter' }).click();
  await page.getByLabel('Nouveau commentaire').fill(body);
  await page.keyboard.press('Meta+Enter');
  await page.waitForTimeout(400);
}

for (const theme of ['light', 'dark']) {
  const page = await session(theme);

  // Tableau de bord : chiffres, chapitres, personnages.
  await page.goto(`${base}/demo`);
  await page.getByText('Mots écrits').waitFor();
  await clean(page);
  await shot(page, 'tableau', theme, page.locator('main div.mx-auto').first());

  // Vue graphique : lignes, scènes, curseur et « À ce moment ». Plus large pour tout l'axe.
  const wide = await session(theme, { width: 1640, height: 760 });
  await wide.goto(`${base}/demo/graphe`);
  await wide.locator('[aria-label^="Scène :"]').first().waitFor();
  await clean(wide);
  await wide.getByRole('slider').first().focus();
  for (let i = 0; i < 12; i++) await wide.keyboard.press('ArrowRight');
  const graph = await box(wide.locator('section[aria-label="Vue graphique de l’histoire"]'));
  const svg = await box(wide.locator('svg[aria-label="Lignes des personnages et scènes"]'));
  await shot(wide, 'graphe', theme, {
    x: graph.x,
    y: graph.y,
    width: graph.width,
    height: svg.y + svg.height - graph.y + 12,
  });
  await wide.context().close();
  await page.goto(`${base}/demo/graphe`);
  await page.locator('[aria-label^="Scène :"]').first().waitFor();
  await clean(page);

  // Explorateur : l'arbre de la barre latérale, dossiers ouverts.
  const side = page.getByRole('complementary', { name: 'Navigation du projet' });
  for (const name of ['Phares du Finistère', 'Légende de la ville d’Ys']) {
    const b = side.locator('button[aria-expanded]', { hasText: name.slice(0, 10) });
    if ((await b.getAttribute('aria-expanded')) === 'false') await b.click();
  }
  await page.waitForTimeout(300);
  const s = await box(side);
  await shot(page, 'fichiers', theme, { x: s.x, y: s.y, width: s.width, height: 720 });

  // Panneau de notes à côté du chapitre.
  await openDoc(page, 'Retrouvailles au port');
  await page.keyboard.press('Meta+j');
  const notes = page.getByRole('region', { name: 'Panneau de notes' });
  await notes.waitFor();
  const vocab = notes.getByText('Vocabulaire').first();
  if (await vocab.isVisible()) await vocab.click();
  await page.waitForTimeout(500);
  const main = await box(page.locator('main').first());
  await shot(page, 'notes', theme, { x: main.x, y: 0, width: main.width, height: 600 });
  await page.keyboard.press('Meta+j');

  // Menu de mise en forme sur une sélection, avec un peu de texte déjà travaillé.
  await openDoc(page, 'L’enterrement');
  await page.locator('.ProseMirror').click();
  await select(page, 1, 23);
  await menu(page).getByRole('button', { name: 'Surligner', exact: true }).click();
  await menu(page).getByRole('button', { name: 'Surligner en jaune' }).click();
  await select(page, 3, 22);
  await menu(page).getByRole('button', { name: /^Gras/ }).click();
  await select(page, 2, 40, 12);
  await menu(page).getByRole('button', { name: 'Surligner', exact: true }).click();
  await page.waitForTimeout(250);
  const m = await box(menu(page));
  const col = await box(page.locator('.ProseMirror'));
  const left = Math.min(m.x, col.x) - 40;
  const right = Math.max(m.x + m.width, col.x + col.width) + 40;
  await shot(page, 'selection', theme, { x: left, y: m.y - 110, width: right - left, height: 380 });
  await page.keyboard.press('Escape');
  await page.mouse.click(10, 790);

  // Commentaires : deux passages commentés, l'un survolé.
  await page.locator('.ProseMirror').click();
  await comment(page, 0, 33, 0, 'Ouverture un peu sèche : poser le décor avant l’arrivée ?');
  await comment(page, 4, 22, 0, 'C’est ici qu’on doit sentir la menace. Ralentir ?');
  await page.mouse.click(10, 790);
  await page.getByRole('article').first().hover();
  await page.waitForTimeout(300);
  const main2 = await box(page.locator('main').first());
  await shot(page, 'commentaires', theme, { x: main2.x, y: 0, width: main2.width, height: 560 });

  // Mode focus : tout l'écran, c'est la fonctionnalité.
  await page.getByRole('button', { name: 'Fermer les commentaires' }).click();
  await page.getByRole('button', { name: /Mode focus/ }).click();
  await page.waitForTimeout(700);
  await shot(page, 'focus', theme);
  await page.keyboard.press('Escape');

  // Historique : différences avec une version précédente.
  await openDoc(page, 'La jetée');
  await page.getByRole('button', { name: /Historique/ }).click();
  await page.getByRole('tab', { name: 'Versions' }).click();
  await page.locator('[data-version-item]').last().click();
  await page.waitForTimeout(600);
  const hist = await box(page.getByRole('complementary', { name: 'Historique' }));
  const main3 = await box(page.locator('main').first());
  await shot(page, 'historique', theme, { x: main3.x, y: hist.y, width: main3.width, height: 560 });

  // Preuve d'écriture : courbe de frappe et chaîne vérifiée.
  await page.getByRole('tab', { name: /Preuve/ }).click();
  await page.waitForTimeout(900);
  const exp = await box(page.getByRole('button', { name: /Exporter le certificat/ }));
  await shot(page, 'preuve', theme, {
    x: hist.x,
    y: hist.y,
    width: hist.width,
    height: exp.y + exp.height + 18 - hist.y,
  });

  await page.context().close();
}

await browser.close();

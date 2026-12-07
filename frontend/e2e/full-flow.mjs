import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

if (process.env.RUN_REAL_E2E !== 'true') {
  console.error('Ce test crée des données fictives. Exécuter uniquement avec RUN_REAL_E2E=true après démarrage des microservices et de Vite.');
  process.exit(2);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const shots = path.join(root, 'docs', 'screenshots');
const BASE_URL = process.env.UI_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_EXECUTABLE_PATH || (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : '/usr/bin/google-chrome'),
  args: ['--no-first-run', '--disable-gpu', '--disable-dev-shm-usage'],
});
const errors = [];
const screenshot = async (page, filename) =>
  page.screenshot({ path: path.join(shots, filename), fullPage: true, animations: 'disabled' });

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.getByText('Services connectés').waitFor({ timeout: 15000 });
  console.log('✓ Dashboard React chargé et connecté aux API');

  await page.locator('.sidebar__item', { hasText: 'Bénéficiaires' }).click();
  await page.getByRole('heading', { name: 'Mes bénéficiaires' }).first().waitFor();
  await page.getByRole('button', { name: /Ajouter un bénéficiaire/i }).first().click();
  await page.locator('#benef-first').fill('Demo');
  await page.locator('#benef-last').fill('ENSET-UI');
  await page.locator('#benef-rib').fill('123456789012345678901234');
  await page.getByRole('dialog').getByRole('button', { name: /Enregistrer le bénéficiaire/i }).click();
  await page.getByText('Demo ENSET-UI').first().waitFor({ timeout: 16000 });
  await screenshot(page, 'step7-beneficiaries.png');
  console.log('✓ Création réelle du bénéficiaire via Gateway + projection CQRS');

  await page.locator('.sidebar__item', { hasText: 'Virements' }).click();
  await page.locator('.page-intro .btn').click();
  await page.locator('#transfer-benef').selectOption({ index: 1 });
  await page.locator('#transfer-amount').fill('150.50');
  await page.locator('#transfer-source').fill('123456789012345678901234');
  await page.locator('#transfer-description').fill('Démo interface React — ENSET');
  await page.getByRole('dialog').getByRole('button', { name: /Créer le virement/i }).click();
  await page.getByText('Démo interface React — ENSET').first().waitFor({ timeout: 16000 });
  await screenshot(page, 'step7-transfers.png');
  console.log('✓ Création réelle du virement (>100 DH) via Gateway + Axon');

  await page.getByRole('button', { name: 'Modifier', exact: false }).first().click();
  await page.getByText('Marquer exécuté').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmer le changement' }).click();
  await page.getByText('Exécuté').first().waitFor({ timeout: 15000 });
  console.log('✓ Transition PENDING → EXECUTED via CommandGateway');

  await page.locator('.sidebar__item', { hasText: 'Assistant IA' }).click();
  await page.getByText('5 outils de consultation disponibles').waitFor({ timeout: 15000 });
  await screenshot(page, 'step7-assistant.png');
  console.log('✓ Assistant : cinq outils MCP détectés, aucun outil de modification');

  await page.locator('.sidebar__item', { hasText: 'Vue d’ensemble' }).click();
  await page.getByText('Demo ENSET-UI').first().waitFor({ timeout: 10000 });
  await screenshot(page, 'step7-dashboard-desktop.png');

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true,
    hasTouch: true, reducedMotion: 'reduce',
  });
  const mpage = await mobile.newPage();
  mpage.on('pageerror', (error) => errors.push(error.message));
  await mpage.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
  await mpage.locator('.connectivity--online').waitFor({ timeout: 15000 });
  await screenshot(mpage, 'step7-dashboard-mobile.png');
  const dimensions = await mpage.evaluate(() => ({
    viewport: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  assert.ok(dimensions.scroll <= dimensions.viewport + 2,
    `Débordement horizontal mobile détecté : ${JSON.stringify(dimensions)}`);
  await mpage.getByRole('button', { name: 'Ouvrir le menu' }).click();
  await mpage.locator('.sidebar--open .sidebar__item', { hasText: 'Bénéficiaires' }).click();
  await mpage.getByText('Demo ENSET-UI').first().waitFor({ timeout: 10000 });
  await screenshot(mpage, 'step7-beneficiaries-mobile.png');
  console.log('✓ Navigation tactile responsive sans débordement horizontal', dimensions);

  assert.deepEqual(errors, [], 'Aucune exception JavaScript côté navigateur');
  console.log('E2E SUCCESS : React + Vite + Gateway + Eureka + CQRS/ES + MCP');
  await mobile.close();
  await context.close();
} finally {
  await browser.close();
}

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const lines = readFileSync(path.join(root, '.env.security-demo.local'), 'utf8').trim().split('\n');
const creds = Object.fromEntries(lines.map(line => line.trim().split(/=(.*)/s).slice(0, 2)));
const base = process.env.SECURE_UI_URL || 'http://127.0.0.1:5180';
const chrome = process.env.CHROME_EXECUTABLE_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ headless: true, executablePath: chrome,
  args: ['--disable-gpu', '--no-first-run', '--disable-dev-shm-usage'] });

async function login(role) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  let token = null;
  page.on('request', req => {
    if (req.url().includes('/queries/beneficiaries')) {
      const header = req.headers()['authorization'];
      if (header?.startsWith('Bearer ')) token = header.slice(7);
    }
  });
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('#username').waitFor({ timeout: 30000 });
  if (role === 'OPERATOR') {
    await page.screenshot({ path: path.join(root, 'docs/screenshots/step9-keycloak-login.png') });
  }
  await page.locator('#username').fill(creds[role + '_USERNAME']);
  await page.locator('#password').fill(creds[role + '_PASSWORD']);
  await page.locator('#kc-login').click();
  await page.locator('.topbar').waitFor({ timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('.connectivity--online'), { timeout: 25000 });
  for (let i = 0; !token && i < 20; i++) await page.waitForTimeout(250);
  assert.ok(token, 'A verified bearer token was not attached to a banking query');
  return { page, ctx, token };
}

async function api(token, url, method = 'GET', body) {
  const res = await fetch(base + url, {
    method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

try {
  const guest = await fetch(base + '/queries/beneficiaries');
  assert.equal(guest.status, 401, 'Unauthenticated GET must be denied');
  console.log('PASS: anonymous GET -> 401');

  const viewer = await login('VIEWER');
  assert.equal(await viewer.page.getByRole('button', { name: /Nouveau virement/ }).count(), 0);
  assert.equal((await api(viewer.token, '/queries/beneficiaries')).status, 200);
  assert.equal((await api(viewer.token, '/commands/beneficiaries', 'POST', {
    firstName: 'Denied', lastName: 'ByViewer', rib: '123456789012345678901234', personType: 'PHYSICAL',
  })).status, 403);
  assert.equal((await api(viewer.token, '/api/chat/tools')).status, 200);
  console.log('PASS: VIEWER reads data, 403 on commands, MCP tools available');
  await viewer.ctx.close();

  const operator = await login('OPERATOR');
  assert.ok(await operator.page.getByRole('button', { name: /Nouveau virement/ }).count() >= 1);
  const created = await api(operator.token, '/commands/beneficiaries', 'POST', {
    firstName: 'SecureDemo', lastName: 'ENSET', rib: '123456789012345678901234', personType: 'PHYSICAL',
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const id = created.data.id;
  let projection;
  for (let i = 0; i < 30; i++) {
    projection = await api(operator.token, '/queries/beneficiaries/' + id);
    if (projection.status === 200) break;
    await operator.page.waitForTimeout(250);
  }
  assert.equal(projection.status, 200, 'CQRS projection must be readable through JWT');
  await operator.page.screenshot({ path: path.join(root, 'docs/screenshots/step9-authorized-dashboard.png'), fullPage: true });
  console.log('PASS: OPERATOR creates beneficiary, JWT validated by Gateway and backend');

  assert.equal((await api(operator.token, '/api/chat/tools')).status, 200);
  const transfer = await api(operator.token, '/commands/transfers', 'POST', {
    beneficiaryId: id, sourceRib: '123456789012345678901234',
    amount: 150.5, description: 'Secure Docker ENSET test', type: 'NORMAL',
  });
  assert.equal(transfer.status, 201, JSON.stringify(transfer.data));
  console.log('PASS: OPERATOR creates transfer with security enabled');
  await operator.ctx.close();

  console.log('SECURITY_E2E_SUCCESS');
} finally {
  await browser.close();
}

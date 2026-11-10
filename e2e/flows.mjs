// End-to-end flow tests with a mocked backend (see mock-backend.mjs). They drive the real screens in Chrome.
//   Terminal 1:  npm run dev -- --port 5181
//   Terminal 2:  npm run test:e2e
// Playwright is not a project dependency: set PLAYWRIGHT_PATH to a playwright-core folder if `playwright-core` is not installed.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createMockBackend } from './mock-backend.mjs';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:5181';
const ART = 'test-results/e2e';
mkdirSync(ART, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright-core').catch(async () => import('/Volumes/Zuntra SSD /back up/playwright/node_modules/playwright-core/index.mjs'));

const browser = await chromium.launch({ channel: 'chrome' });
const mock = createMockBackend();
const results = [];
const newContext = async (viewport = { width: 1280, height: 900 }) => { const c = await browser.newContext({ viewport }); await mock.install(c); return c; };
async function flow(name, fn) {
  const errors = [];
  try { await fn(errors); const bad = errors.filter((e) => !/favicon|Failed to load resource/.test(e)); assert.deepEqual(bad, [], 'console errors during the flow'); results.push({ name, ok: true }); }
  catch (error) { if (currentPage) await shot(currentPage, 'FAILED-' + name.split('.')[0]); results.push({ name, ok: false, error: String(error.message).split('\n').filter((l) => l.trim() && !/^Call log/.test(l.trim())).slice(0, 3).join(' | ') }); }
}
let currentPage;
const watch = (page, errors) => { currentPage = page; page.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); };
const shot = (page, name) => page.screenshot({ path: `${ART}/${name}.png`, fullPage: true }).catch(() => {});

const user = { name: 'Priya Test', email: 'priya@test.example', password: 'CorrectHorse9!' };
let owner; let ownerPage;

await flow('1. A new person signs up and reaches their workspace', async (errors) => {
  owner = await newContext(); ownerPage = await owner.newPage(); watch(ownerPage, errors);
  await ownerPage.goto(`${BASE}/signup`);
  await ownerPage.getByPlaceholder('e.g. Alex Morgan').fill(user.name);
  await ownerPage.getByPlaceholder('name@company.com').fill(user.email);
  await ownerPage.getByPlaceholder('Min 8 characters').fill(user.password);
  await ownerPage.getByRole('button', { name: /create account/i }).last().click();
  await ownerPage.getByText('Save your recovery code').waitFor();
  assert.ok(await ownerPage.getByText('RECOVERY-CODE-1234').isVisible(), 'recovery code is shown');
  const cont = ownerPage.getByRole('button', { name: /continue to workspace/i });
  assert.ok(await cont.isDisabled(), 'Continue stays disabled until the code is confirmed saved');
  await ownerPage.getByText("I've saved my recovery code").click(); await cont.click();
  await ownerPage.getByText(/Welcome, Priya/).waitFor(); assert.match(ownerPage.url(), /\/app\/.+\/home/);
  assert.equal(mock.state.orgs.length, 1, 'a workspace was created');
  await ownerPage.waitForTimeout(500);
  const wsCalls = mock.state.calls.filter(c => c === 'zuntra_get_workspaces').length;
  console.log(`      workspace list requested ${wsCalls}x from sign-up to home`);
  assert.ok(wsCalls <= 4, `the workspace list should be shared between screens, not re-fetched (${wsCalls} requests)`);
});

await flow('2. They create and publish a card, and it appears in My cards', async (errors) => {
  watch(ownerPage, errors);
  await ownerPage.getByRole('button', { name: /create a card/i }).first().click();
  await ownerPage.getByPlaceholder('e.g. Alex Morgan').fill(user.name);
  await ownerPage.getByPlaceholder('e.g. VP of Operations').fill('Founder');
  await ownerPage.getByPlaceholder('Email address').fill(user.email);
  await ownerPage.getByLabel('Publish this card').check();
  await ownerPage.getByRole('button', { name: /create & publish/i }).click();
  await ownerPage.getByRole('button', { name: /^Share Priya Test/ }).first().waitFor(); // a published card offers Share
  assert.equal(mock.state.cards.length, 1); assert.equal(mock.state.cards[0].is_active, true, 'card was published');
});

await flow('3. A visitor opens the shared card and sends their details', async (errors) => {
  const visitor = await newContext({ width: 390, height: 844 }); const page = await visitor.newPage(); watch(page, errors);
  await page.goto(`${BASE}/card/priya-test`);
  await page.getByText('Priya Test').first().waitFor();
  assert.ok(await page.getByText('Founder').first().isVisible(), 'role is shown');
  await page.getByRole('button', { name: /exchange details/i }).first().click();
  await page.getByLabel(/your name/i).fill('Sam Visitor'); await page.getByLabel(/email \(or phone\)/i).fill('sam@example.com');
  await shot(page, '3-exchange-form');
  await page.getByRole('button', { name: /exchange information/i }).click();
  await page.getByText(/Sent your details to Priya Test/).waitFor();
  assert.equal(mock.state.leads.length, 1); assert.equal(mock.state.leads[0].contact_email, 'sam@example.com');
  await visitor.close();
});

await flow('4. The owner sees the new contact in Contacts', async (errors) => {
  watch(ownerPage, errors);
  await ownerPage.reload(); // an open dashboard shows new contacts after a refresh
  await ownerPage.getByRole('link', { name: /^contacts/i }).first().click().catch(async () => ownerPage.getByText('Contacts', { exact: true }).first().click());
  await ownerPage.getByText('Sam Visitor').waitFor(); assert.ok(await ownerPage.getByText('sam@example.com').first().isVisible());
});

await flow('5. A repeat contact is flagged as a duplicate and can be merged', async (errors) => {
  watch(ownerPage, errors);
  const v = await newContext(); const page = await v.newPage();
  await page.goto(`${BASE}/card/priya-test`); await page.getByRole('button', { name: /exchange details/i }).first().click();
  await page.getByLabel(/your name/i).fill('Samuel Visitor'); await page.getByLabel(/email \(or phone\)/i).fill('SAM@example.com');
  await page.getByRole('button', { name: /exchange information/i }).click(); await page.getByText(/Sent your details/).waitFor(); await v.close();
  assert.equal(mock.state.leads.length, 2);
  await ownerPage.reload(); await ownerPage.getByRole('button', { name: 'Samuel Visitor', exact: true }).waitFor();
  assert.equal(await ownerPage.getByText('Possible duplicate').count(), 2, 'both copies are flagged');
  await shot(ownerPage, '5-duplicates');
  await ownerPage.getByRole('button', { name: /^merge with/i }).first().click();
  await ownerPage.getByRole('button', { name: /^merge$/i }).click();
  await ownerPage.waitForFunction(() => !/Possible duplicate/.test(document.body.innerText), null, { timeout: 5000 });
  assert.equal(mock.state.leads.filter((l) => !l.deleted_at).length, 1, 'one live contact is left');
});

await flow('6. Wrong password is explained; the right one signs in; sign out works', async (errors) => {
  const c = await newContext(); const page = await c.newPage(); watch(page, errors);
  await page.goto(`${BASE}/login`);
  await page.getByPlaceholder('name@company.com').fill(user.email); await page.getByPlaceholder('Enter your password').fill('wrong-password-1');
  await page.getByRole('button', { name: /sign in/i }).last().click();
  await page.getByText(/incorrect email or password/i).waitFor();
  await page.getByPlaceholder('Enter your password').fill(user.password); await page.getByRole('button', { name: /sign in/i }).last().click();
  await page.waitForURL(/\/(admin|app)/); await page.getByText(/Welcome, Priya/).waitFor();
  await c.close();
});

await flow('7. An unpublished card is not public, and unknown pages show not-found', async (errors) => {
  mock.state.cards[0].is_active = false;
  const c = await newContext(); const page = await c.newPage(); watch(page, errors);
  await page.goto(`${BASE}/card/priya-test`); await page.getByText('Card Not Found').waitFor();
  await page.goto(`${BASE}/definitely-not-a-page`); await page.getByText(/page not found/i).first().waitFor();
  mock.state.cards[0].is_active = true; await c.close();
});

await flow('8. A saved contacts view survives a reload and can be removed', async (errors) => {
  watch(ownerPage, errors);
  ownerPage.once('dialog', (d) => d.accept('New this week'));
  await ownerPage.getByLabel('Filter by pipeline status').selectOption('new');
  await ownerPage.getByRole('button', { name: 'Save this view' }).click();
  await ownerPage.getByRole('button', { name: 'New this week', exact: true }).waitFor();
  await ownerPage.reload(); await ownerPage.getByRole('button', { name: 'New this week', exact: true }).waitFor();
  await ownerPage.getByRole('button', { name: 'Delete saved view New this week' }).click();
  await ownerPage.getByRole('button', { name: 'New this week', exact: true }).waitFor({ state: 'detached' });
});

await flow('9. An empty Contacts page can be filled with clearly marked samples, then cleared', async (errors) => {
  watch(ownerPage, errors);
  mock.state.leads = []; // pretend this workspace has no contacts yet
  await ownerPage.reload();
  await ownerPage.getByText('No captured contacts yet').waitFor();
  await ownerPage.getByRole('button', { name: /add a few sample contacts/i }).click();
  await ownerPage.getByText('Maya Thompson').waitFor();
  assert.ok(await ownerPage.getByText(/sample contacts/i).first().isVisible(), 'the page says these are samples');
  await shot(ownerPage, '10-sample-contacts');
  await ownerPage.getByRole('button', { name: /clear sample contacts/i }).click();
  await ownerPage.getByText('No captured contacts yet').waitFor();
  assert.equal(mock.state.leads.length, 0, 'the samples are gone');
});

await flow('10. The cards list has one clear next step, a tidy menu, and a labelled publish switch', async (errors) => {
  watch(ownerPage, errors);
  await ownerPage.getByRole('link', { name: /^my cards/i }).first().click();
  await ownerPage.getByRole('button', { name: /Priya Test's card is published/i }).first().waitFor();
  assert.ok(await ownerPage.getByRole('button', { name: /^Share Priya Test/ }).first().isVisible(), 'a published card offers Share as the main action');
  assert.ok(await ownerPage.getByRole('button', { name: /^Edit Priya Test/ }).first().isVisible(), 'Edit is next to it');
  assert.ok(await ownerPage.getByRole('button', { name: /Priya Test's card is published. Unpublish it/i }).first().isVisible(), 'the status says what it is and what clicking does');
  assert.ok(await ownerPage.getByRole('button', { name: /Priya Test's card is published/i }).first().getByText('Published', { exact: true }).isVisible(), 'the state is shown in words');
  assert.equal(await ownerPage.getByRole('button', { name: /^Delete Priya Test/ }).count(), 0, 'delete is not sitting in the row');
  await ownerPage.getByRole('button', { name: /More actions for Priya Test/ }).first().click();
  for (const item of ['Preview card', 'Open public card', 'Copy link', 'Email signature', 'Download QR code', 'Delete card']) {
    assert.ok(await ownerPage.getByRole('menuitem', { name: new RegExp(item, 'i') }).isVisible(), `menu has "${item}"`);
  }
  await shot(ownerPage, '11-card-menu');
  await ownerPage.keyboard.press('Escape');
  assert.equal(await ownerPage.getByRole('menu').count(), 0, 'Escape closes the menu');
  await ownerPage.getByRole('button', { name: /More actions for Priya Test/ }).first().click();
  await ownerPage.getByRole('menuitem', { name: /Delete card/i }).click();
  await ownerPage.getByText('Delete card permanently?').waitFor();
  assert.ok(await ownerPage.getByText(/will stop working/).isVisible(), 'the warning says what happens to the link');
  await ownerPage.getByText('Cancel', { exact: true }).click();
  assert.equal(mock.state.cards.length, 1, 'cancelling keeps the card');
  assert.ok(await ownerPage.getByLabel('Sort cards').isVisible(), 'cards can be sorted');
});

await flow('11. Opening a private page while signed out asks for login, then returns to that page', async (errors) => {
  const c = await newContext(); const page = await c.newPage(); watch(page, errors);
  await page.goto(`${BASE}/app/${mock.state.orgs[0].id}/leads`);
  await page.getByRole('heading', { name: 'Sign in to workspace' }).waitFor({ timeout: 8000 });
  await page.getByPlaceholder('name@company.com').fill(user.email); await page.getByPlaceholder('Enter your password').fill(user.password);
  await page.getByRole('button', { name: /sign in/i }).last().click();
  await page.waitForFunction(() => /\/leads/.test(location.pathname), null, { timeout: 6000 });
  await c.close();
});

await browser.close();
let failed = 0;
for (const r of results) { console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '\n      ' + r.error}`); if (!r.ok) failed++; }
console.log(`\n${results.length - failed} of ${results.length} flows passed`);
process.exit(failed ? 1 : 0);

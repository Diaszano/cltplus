// Browser smoke tests against the built site in dist/. Named *.e2e.ts so a plain `bun test`
// (unit tests) skips them; run with `bun run test:e2e`.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { chromium, type Browser, type Page } from 'playwright';
import { tools } from '../../src/lib/tools';

const BASE = '/cltplus';
const DIST = new URL('../../dist', import.meta.url).pathname;
const PAGES = ['', ...tools.map((tool) => tool.key), 'guia', 'aviso-legal'];
const MONEY = /^R\$\s?\d{1,3}(\.\d{3})*,\d{2}$/;

let server: ReturnType<typeof Bun.serve>;
let browser: Browser;

/** Serves dist/ under the site's base path, resolving folders to their index.html. */
async function serveDist(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith(BASE)) return new Response('Not found', { status: 404 });
  const path = DIST + decodeURIComponent(pathname.slice(BASE.length));
  for (const candidate of [path, `${path}/index.html`, `${path}index.html`]) {
    const file = Bun.file(candidate);
    if (!candidate.endsWith('/') && (await file.exists())) return new Response(file);
  }
  return new Response('Not found', { status: 404 });
}

/** Opens a page and collects JavaScript and console errors raised while it loads. */
async function open(path: string): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const response = await page.goto(`http://localhost:${server.port}${BASE}/${path}`);
  expect(response?.status()).toBe(200);
  await page.waitForLoadState('networkidle');
  return { page, errors };
}

beforeAll(async () => {
  if (!(await Bun.file(`${DIST}/index.html`).exists())) {
    throw new Error('dist/ is missing: run `bun run build` first.');
  }
  server = Bun.serve({ port: 0, fetch: serveDist });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  server?.stop();
});

describe.each(PAGES)('/%s', (path) => {
  test('loads without errors and shows a calculated result', async () => {
    const { page, errors } = await open(path);
    expect(errors).toEqual([]);

    for (const value of await page.locator('[data-result-value]').allTextContents()) {
      expect(value.trim()).toMatch(MONEY);
    }
    // Regression: tax period inputs must use the shared .input wrapper, or they lose the theme
    for (const parent of await page
      .locator('input[name^="tax-"]')
      .evaluateAll((inputs) => inputs.map((input) => input.parentElement?.className ?? ''))) {
      expect(parent.split(' ')).toContain('input');
    }
    await page.close();
  }, 30_000);
});

test('home sample shows the net salary', async () => {
  const { page } = await open('');
  const values = await page.locator('.featured-tool__sample dd').allTextContents();
  expect(values.length).toBeGreaterThan(0);
  for (const value of values) expect(value.trim()).toMatch(/^[−-]?\s?R\$\s?[\d.]+,\d{2}$/);
  await page.close();
}, 30_000);

test('net salary recalculates as the salary changes', async () => {
  const { page } = await open('salario-liquido');
  const result = page.locator('[data-result-value]').first();
  const before = (await result.textContent())?.trim();
  await page.locator('#salario').fill('5.000,00');
  await page.waitForFunction(
    (old) => document.querySelector('[data-result-value]')?.textContent?.trim() !== old,
    before,
  );
  expect((await result.textContent())?.trim()).toMatch(MONEY);
  await page.close();
}, 30_000);

// Browser smoke tests against the built site in dist/. Named *.e2e.ts so a plain `bun test`
// (unit tests) skips them; run with `bun run test:e2e`.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { chromium, type Browser, type Page } from 'playwright';
import { payrollGuide } from '../../src/lib/payroll-guide';
import { tools } from '../../src/lib/tools';

const BASE = '/cltplus';
const DIST = new URL('../../dist', import.meta.url).pathname;
const PAGES = ['', ...tools.map((tool) => tool.key), 'guia', 'aviso-legal', 'configuracoes'];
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

describe('custom vacation split on /melhor-data-ferias', () => {
  /** Day values of the period rows that are on screen, in order. */
  const periods = (page: Page) =>
    page.evaluate(() =>
      ['p1', 'p2', 'p3']
        .filter((id) => !document.getElementById(id)!.closest<HTMLElement>('.split__row')!.hidden)
        .map((id) => (document.getElementById(id) as HTMLInputElement).value),
    );

  async function openCustom() {
    const { page } = await open('melhor-data-ferias');
    await page.getByText('Eu escolho').click();
    return page;
  }

  async function setTotal(page: Page, total: string) {
    await page.locator('#dias').fill(total);
    await page.locator('#dias').press('Enter');
  }

  test('starts with one period holding every day', async () => {
    const page = await openCustom();
    expect(await periods(page)).toEqual(['30']);
    expect(await page.locator('#p1').evaluate((input: HTMLInputElement) => input.readOnly)).toBe(
      true,
    );
    expect(await page.locator('#add-period').isEnabled()).toBe(true);
    expect(await page.locator('#remove-period').isVisible()).toBe(false);
    expect(await page.locator('#custom-picker .picker-step').count()).toBe(1);
    await page.close();
  }, 30_000);

  test('adds a 2nd and a 3rd period, then stops at three', async () => {
    const page = await openCustom();
    await page.locator('#add-period').click();
    expect(await periods(page)).toEqual(['25', '5']);
    expect(await page.locator('#p1').evaluate((input: HTMLInputElement) => input.readOnly)).toBe(
      false,
    );
    expect(await page.locator('#custom-picker .picker-step').count()).toBe(2);

    await page.locator('#add-period').click();
    expect(await periods(page)).toEqual(['20', '5', '5']);
    expect(await page.locator('#add-period').isDisabled()).toBe(true);
    expect(await page.locator('#split-limit').textContent()).toContain('máximo são 3 períodos');
    expect(await page.locator('#custom-picker .picker-step').count()).toBe(3);

    await page.locator('#remove-period').click();
    expect(await periods(page)).toEqual(['25', '5']);
    await page.locator('#remove-period').click();
    expect(await periods(page)).toEqual(['30']);
    expect(await page.locator('#remove-period').isVisible()).toBe(false);
    await page.close();
  }, 30_000);

  test('the 2nd period needs 10 days and the 3rd needs 24', async () => {
    const page = await openCustom();
    const canAdd = () => page.locator('#add-period').isEnabled();
    const hint = async () => (await page.locator('#split-limit').textContent()) ?? '';

    await setTotal(page, '8');
    expect(await periods(page)).toEqual(['8']);
    expect(await canAdd()).toBe(false);
    expect(await hint()).toContain('menos de 10 dias');

    await setTotal(page, '10');
    expect(await canAdd()).toBe(true);
    await page.locator('#add-period').click();
    expect(await periods(page)).toEqual(['5', '5']);
    expect(await canAdd()).toBe(false);
    expect(await hint()).toContain('24 dias ou mais');

    await setTotal(page, '23');
    expect(await periods(page)).toEqual(['18', '5']);
    expect(await canAdd()).toBe(false);

    await setTotal(page, '24');
    expect(await canAdd()).toBe(true);
    await page.locator('#add-period').click();
    expect(await periods(page)).toEqual(['14', '5', '5']);
    await page.close();
  }, 30_000);

  test('below 24 days no period needs 14 days; from 24 one does', async () => {
    const page = await openCustom();
    for (const total of ['10', '13', '14', '16', '18', '19', '23']) {
      await setTotal(page, total);
      expect(await page.locator('#add-period').isEnabled()).toBe(true);
    }

    // 16 days splits into 11 + 5 with no 14-day period, and the flow carries on
    await setTotal(page, '16');
    await page.locator('#add-period').click();
    expect(await periods(page)).toEqual(['11', '5']);
    expect(await page.locator('#split-msg').textContent()).not.toContain('Divisão inválida');
    expect(await page.locator('#results-title').textContent()).toContain('1º período (11 dias)');

    // From 24 days art. 134 §1º applies: 12 + 12 has no 14-day period
    await setTotal(page, '24');
    await page.locator('#add-period').click();
    await page.locator('#p1').fill('12');
    await page.locator('#p2').fill('12');
    await page.locator('#p2').press('Enter');
    expect(await page.locator('#split-msg').textContent()).toContain('pelo menos 14 dias');
    await page.close();
  }, 30_000);

  test('lowering the total drops the periods it can no longer hold', async () => {
    const page = await openCustom();
    await page.locator('#add-period').click();
    await page.locator('#add-period').click();
    expect(await periods(page)).toEqual(['20', '5', '5']);

    await setTotal(page, '20');
    expect(await periods(page)).toEqual(['15', '5']);
    await setTotal(page, '9');
    expect(await periods(page)).toEqual(['9']);
    expect(await page.locator('#remove-period').isVisible()).toBe(false);
    await page.close();
  }, 30_000);

  test('a period whose length changes loses its chosen start date', async () => {
    const page = await openCustom();
    await page.locator('#add-period').click(); // 25 + 5
    await page.locator('.option__save').first().click();
    expect(await page.locator('#p1-inicio').inputValue()).not.toBe('');
    expect(await page.locator('#results-title').textContent()).toContain('2º período (5 dias)');

    await page.locator('#remove-period').click(); // back to 30
    expect(await page.locator('#p1-inicio').inputValue()).toBe('');
    expect(await page.locator('#results-title').textContent()).toContain('1º período (30 dias)');
    await page.close();
  }, 30_000);

  test('keeps the periods after a reload', async () => {
    const page = await openCustom();
    await page.locator('#add-period').click();
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(await periods(page)).toEqual(['25', '5']);
    await page.close();
  }, 30_000);
});

describe('settings page', () => {
  const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
  const checked = (page: Page) => page.locator('input[name=theme]:checked').getAttribute('value');
  const notice = (page: Page, text: string) =>
    page.waitForFunction(
      (expected) => document.querySelector('#privacy-message')?.textContent?.includes(expected),
      text,
    );

  test('the palette applies at once, survives a reload and reaches other pages', async () => {
    const { page, errors } = await open('configuracoes');
    expect(await checked(page)).toBe('system');

    await page.getByText('Mocha', { exact: true }).click();
    expect(await theme(page)).toBe('mocha');

    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(await checked(page)).toBe('mocha');
    expect(await theme(page)).toBe('mocha');

    await page.goto(page.url().replace('configuracoes', 'ferias'));
    expect(await theme(page)).toBe('mocha');

    await page.goto(page.url().replace('ferias', 'configuracoes'));
    await page.getByText('Latte', { exact: true }).click();
    expect(await theme(page)).toBe('latte');
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);

  test('simulating without saving shows a notice on every page until it is turned off', async () => {
    const { page, errors } = await open('configuracoes');
    const base = page.url().replace('configuracoes', '');
    await page.getByText('Simular sem salvar').click();
    await notice(page, 'Simulação temporária ativada.');
    expect(await page.locator('#simulation-mode').textContent()).toBe('Simulação temporária');

    await page.goto(`${base}ferias`);
    const chip = page.locator('[data-temporary-chip]');
    expect(await chip.isVisible()).toBe(true);
    expect(await chip.getAttribute('href')).toContain('/configuracoes');

    await page.goto(`${base}configuracoes`);
    await page.getByText('Simular sem salvar').click();
    await notice(page, 'Salvamento neste aparelho ativado.');
    await page.goto(`${base}ferias`);
    expect(await page.locator('[data-temporary-chip]').isVisible()).toBe(false);
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);

  test('erasing removes what the tools saved', async () => {
    const { page, errors } = await open('ferias');
    const saved = () =>
      page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith('cltplus:')));
    await page.locator('#salario').fill('4.000,00');
    await page.locator('#salario').press('Enter');
    expect(await saved()).toBe(true);

    await page.goto(page.url().replace('ferias', 'configuracoes'));
    page.once('dialog', (dialog) => void dialog.accept());
    await page.getByRole('button', { name: 'Apagar meus dados deste aparelho' }).click();
    await notice(page, 'Os dados das simulações foram apagados');
    expect(await saved()).toBe(false);
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);
});

describe('compare proposals', () => {
  const visible = (page: Page, id: string) => page.locator(`#${id}`).isVisible();
  const kind = (page: Page, label: string) => page.getByText(label, { exact: true }).click();

  test('shows one comparison at a time, remembers the choice and follows a link', async () => {
    const { page, errors } = await open('comparar-propostas');
    expect([await visible(page, 'clt-pj'), await visible(page, 'clt-clt')]).toEqual([true, false]);

    await kind(page, 'Duas propostas CLT');
    expect([await visible(page, 'clt-pj'), await visible(page, 'clt-clt')]).toEqual([false, true]);

    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(await visible(page, 'clt-clt')).toBe(true);

    await page.goto(`${page.url().split('#')[0]}#clt-pj`);
    expect([await visible(page, 'clt-pj'), await visible(page, 'clt-clt')]).toEqual([true, false]);
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);

  test('CLT x PJ starts with the essentials and ends in one sentence', async () => {
    const { page, errors } = await open('comparar-propostas');
    expect(await page.locator('details.more[open]').count()).toBe(0);
    expect(await visible(page, 'clt-salary')).toBe(true);
    expect(await visible(page, 'pj-costs')).toBe(false); // optional, folded away

    await page.locator('#clt-salary').fill('8.000,00');
    await page.locator('#pj-invoice').fill('10.000,00');
    await page.locator('#pj-rate').fill('6');
    expect(await page.locator('#clt-pj-lead').textContent()).toMatch(/^O (PJ|CLT) rende mais$/);
    expect(await page.locator('#clt-pj-amount').textContent()).toMatch(/^R\$\s[\d.]+,\d{2}$/);
    expect(await page.locator('#clt-pj-unit').textContent()).toBe('a mais por ano');
    expect(await page.locator('.versus__tile.is-winner').count()).toBe(1);
    expect(await page.locator('#clt-pj-basis').textContent()).toContain('Conta:');
    expect(await page.locator('#clt-pj-result').evaluate((el: HTMLDetailsElement) => el.open)).toBe(
      false,
    );
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);

  test('the questions about equivalence explain what to fill in', async () => {
    const { page, errors } = await open('comparar-propostas');
    await page.selectOption('#clt-pj-mode', 'pj');
    expect(await page.locator('#clt-pj-mode-hint').textContent()).toContain('quanto você precisa');
    expect(await visible(page, 'pj-invoice')).toBe(false);

    await page.selectOption('#clt-pj-mode', 'clt');
    expect(await page.locator('#clt-pj-mode-hint').textContent()).toContain('qual salário CLT');
    expect(await visible(page, 'clt-salary')).toBe(false);
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);

  test('who does not know the company tax can estimate it through the Simples Nacional', async () => {
    const { page, errors } = await open('comparar-propostas');
    await page.locator('#clt-salary').fill('8.000,00');
    await page.locator('#pj-invoice').fill('10.000,00');
    await page.getByText('Não sei o imposto: estimar pelo Simples Nacional').click();

    expect(await page.locator('#pj-simples-status').textContent()).toMatch(/R\$\s120\.000,00/);
    expect(await page.locator('#pj-simples-iii').textContent()).toBe('Usar 6% (Anexo III)');
    expect(await page.locator('#pj-simples-v').textContent()).toBe('Usar 15,5% (Anexo V)');

    await page.locator('#pj-simples-v').click();
    expect(await page.locator('#pj-rate').inputValue()).toBe('15,5');
    expect(await page.locator('#clt-pj-unit').textContent()).toContain('por ano');

    await page.locator('#pj-invoice').fill('400.000,00'); // 4.8 million a year: beyond the estimate
    expect(await page.locator('#pj-simples-iii').isHidden()).toBe(true);
    expect(await page.locator('#pj-simples-status').textContent()).toContain('limite');

    await page.selectOption('#clt-pj-mode', 'pj'); // the invoice is the answer here
    expect(await page.locator('#pj-simples-status').textContent()).toContain('Neste modo');
    expect(errors).toEqual([]);
    await page.close();
  }, 30_000);

  test('two CLT offers end in a verdict', async () => {
    const { page, errors } = await open('comparar-propostas');
    await kind(page, 'Duas propostas CLT');
    await page.locator('#salary-A').fill('5.000,00');
    await page.locator('#salary-B').fill('6.000,00');
    expect(await page.locator('#offer-lead').textContent()).toBe(
      'A proposta B deixa mais dinheiro',
    );
    expect(await page.locator('#offer-amount').textContent()).toMatch(/^R\$\s[\d.]+,\d{2}$/);
    expect(await page.locator('#offer-tile-b').getAttribute('class')).toContain('is-winner');
    await page.locator('#salary-B').fill('4.000,00');
    expect(await page.locator('#offer-lead').textContent()).toBe(
      'A proposta A deixa mais dinheiro',
    );
    expect(await page.locator('#offer-tile-a').getAttribute('class')).toContain('is-winner');
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);

  test('a folded section opens by itself when it holds an error', async () => {
    const { page, errors } = await open('comparar-propostas');
    const section = page.locator('details:has(#pj-months)');
    await section.locator('summary').click();
    await page.locator('#pj-months').fill('99');
    await section.locator('summary').click(); // fold it again with the bad value inside
    expect(await section.evaluate((el: HTMLDetailsElement) => el.open)).toBe(false);

    await page.locator('#clt-salary').fill('1.000,00'); // any change recalculates
    expect(await section.evaluate((el: HTMLDetailsElement) => el.open)).toBe(true);
    expect(errors).toEqual([]); // no script or CSP violation along the way
    await page.close();
  }, 30_000);
});

describe('payroll guide', () => {
  test('lists every entry, filters by topic and opens one by its link', async () => {
    const { page, errors } = await open('guia');
    const shown = () => page.locator('.guide-entry:visible').count();
    expect(await shown()).toBe(payrollGuide.length);

    await page.locator('#guide-search').fill('noturno');
    expect(await shown()).toBe(1);
    expect(await page.locator('#adicional-noturno').isVisible()).toBe(true);
    await page.locator('#guide-clear').click();
    expect(await shown()).toBe(payrollGuide.length);

    await page.goto(`${page.url().split('#')[0]}#fgts`);
    expect(await page.locator('#fgts').isVisible()).toBe(true);
    expect(await page.locator('#fgts a').first().getAttribute('href')).toContain('planalto.gov.br');
    expect(errors).toEqual([]);
    await page.close();
  }, 30_000);
});

test('the header links to the GitHub repository in a new tab', async () => {
  const { page, errors } = await open('');
  const link = page.locator('a.icon-link[href="https://github.com/Diaszano/cltplus"]');
  expect(await link.count()).toBe(1);
  expect(await link.getAttribute('target')).toBe('_blank');
  expect(await link.getAttribute('rel')).toContain('noopener');
  expect(await link.getAttribute('aria-label')).toContain('GitHub');
  expect(errors).toEqual([]);
  await page.close();
}, 30_000);

describe.each(['melhor-data-ferias', 'salario-mes-ferias'])('holiday city on /%s', (path) => {
  test('searches without accents and restores the selected city and coverage', async () => {
    const { page, errors } = await open(path);
    await page.locator('#cidade-busca').fill('campinas');
    expect(
      await page
        .locator('#cidade option[value="3509502"]')
        .evaluate((option) => (option as HTMLOptionElement).hidden),
    ).toBe(false);
    await page.locator('#cidade').selectOption('3509502');
    expect(await page.locator('#cidade-cobertura').textContent()).toContain(
      'Algumas datas municipais estão cadastradas',
    );
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(await page.locator('#cidade').inputValue()).toBe('3509502');
    expect(await page.locator('#cidade-cobertura').textContent()).toContain(
      'Algumas datas municipais estão cadastradas',
    );
    expect(errors).toEqual([]);
    await page.close();
  }, 30_000);
});

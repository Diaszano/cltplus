import { readFile, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';

export const INSS_URL =
  'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal';
export const irrfUrl = (year: number) =>
  'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/' + year;
const CLT_URL =
  'https://www2.camara.leg.br/legin/fed/declei/1940-1949/decreto-lei-5452-1-maio-1943-415500-normaatualizada-pe.html';

type DatedRule = { from: string; through?: string; source: string };
type Bracket = { upTo: number | null; rate: number; deduction: number };
type Reduction = { fullUpTo: number; fullCap: number; partialUpTo: number; a: number; b: number };
type InssRule = DatedRule & { brackets: { upTo: number; rate: number }[] };
type IrrfRule = DatedRule & {
  brackets: Bracket[];
  dependentDeduction: number;
  simplifiedDiscount: number;
  reduction: Reduction | null;
};
type Rules = { inss: InssRule[]; irrf: IrrfRule[] };

function requireValue<T>(value: T | undefined | null, label: string): T {
  if (value == null) throw new Error('Campo oficial ausente: ' + label);
  return value;
}

function check(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error('Formato oficial inesperado: ' + label);
}

const months = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const htmlText = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/(?:p|h[1-6]|div|td|th|tr)>|<br\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFC');

const lower = (value: string) => value.toLocaleLowerCase('pt-BR');

function content(html: string): string {
  const start = html.search(/<div\b[^>]*id=["']parent-fieldname-text["']/i);
  check(start !== -1, 'conteúdo principal');
  return html.slice(start);
}

function tableAfter(html: string, title: RegExp) {
  const section = /<(p|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const headings = [...html.matchAll(section)].filter((item) =>
    title.test(lower(htmlText(item[2]))),
  );
  check(headings.length === 1, 'uma única seção ' + title.source);
  const [heading] = headings;
  const after = html.slice(heading.index + heading[0].length);
  const table = requireValue(/<table\b[^>]*>([\s\S]*?)<\/table>/i.exec(after), title.source);
  const rows = [...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((row) =>
    [...row[1].matchAll(/<(td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((cell) => htmlText(cell[2])),
  );
  return {
    prefix: htmlText(after.slice(0, table.index)),
    rows,
    after: after.slice(table.index + table[0].length),
  };
}

function datedRule(text: string, source: string): DatedRule {
  const [, month, year] = requireValue(
    /(?:^| )([a-zç]+) de (\d{4})\b/i.exec(lower(text)),
    'mês e ano de vigência',
  );
  const index = months.indexOf(month);
  check(index >= 0, 'mês da vigência');
  return {
    from: year + '-' + String(index + 1).padStart(2, '0') + '-01',
    through: year + '-12-31',
    source,
  };
}

const brazilNumber = (value: string) => Number(value.replaceAll('.', '').replace(',', '.'));
const moneyValues = (text: string) =>
  [...text.matchAll(/R\$\s*([\d.]+,\d{2})/g)].map((match) => brazilNumber(match[1]));
const cents = (value: number) => Math.round(value * 100);

function singleMoney(text: string): number {
  const values = moneyValues(text);
  check(values.length === 1, 'valor monetário de ' + text);
  return values[0];
}

function percent(text: string): number {
  if (/^[-–—]$/.test(text)) return 0;
  const [, value] = requireValue(/^(\d+(?:,\d+)?)\s*%$/.exec(text), 'alíquota de ' + text);
  return Number((brazilNumber(value) / 100).toFixed(8));
}

function readBound(text: string, previous: number, first: boolean, open: boolean): number | null {
  const values = moneyValues(text);
  if (open) {
    check(
      /^acima de\b/i.test(text) && values.length === 1 && values[0] === previous,
      'faixa final',
    );
    return null;
  }
  if (first) {
    check(/^at[eé]\s/i.test(text) && values.length === 1 && values[0] > 0, 'faixa inicial');
    return values[0];
  }
  check(/^de\b/i.test(text) && values.length === 2, 'intervalo de faixa');
  check(cents(values[0]) === cents(previous) + 1 && values[1] >= values[0], 'limites de faixa');
  return values[1];
}

export function parseInss(html: string): InssRule {
  const page = content(html);
  const title = /^(?:1\.\s*)?para empregado,\s*empregado doméstico e trabalhador avulso\s*:?$/;
  const section = tableAfter(page, title);
  const date = requireValue(
    /tabelas? v[aá]lidas? a partir da compet[eê]ncia\s+([a-zç]+ de \d{4})/i.exec(htmlText(page)),
    'vigência da tabela previdenciária',
  );
  const [header, ...rows] = section.rows;
  check(
    header?.length === 2 &&
      /salário de contribuição/i.test(header[0]) &&
      /alíquota progressiva/i.test(header[1]) &&
      rows.length === 4,
    'colunas ou quantidade de faixas do INSS',
  );
  let previous = 0;
  let previousRate = 0;
  const brackets = rows.map((row, index) => {
    check(row.length === 2, 'linha do INSS');
    const upTo = requireValue(readBound(row[0], previous, index === 0, false), 'teto do INSS');
    const rate = percent(row[1]);
    check(rate > previousRate && rate <= 1, 'alíquota progressiva do INSS');
    previous = upTo;
    previousRate = rate;
    return { upTo, rate };
  });
  return { ...datedRule(date[1], INSS_URL), brackets };
}

function parseReduction(rows: string[][]): Reduction {
  const [header, zero, partial] = rows;
  check(
    rows.length === 3 &&
      header.length === 2 &&
      /rendimentos tributáveis/i.test(header[0]) &&
      /redução do imposto/i.test(header[1]) &&
      zero.length === 2 &&
      partial.length === 2,
    'tabela da redução do IRRF',
  );
  const fullUpTo = singleMoney(zero[0]);
  const fullCap = singleMoney(zero[1]);
  const partialUpTo = requireValue(
    readBound(partial[0], fullUpTo, false, false),
    'teto da redução',
  );
  const [, a, b] = requireValue(
    /R\$\s*([\d.]+,\d{2})\s*[-−]\s*\(\s*(0,\d+)\s*[x×]/.exec(partial[1]),
    'fórmula da redução',
  );
  const constant = brazilNumber(a);
  const coefficient = brazilNumber(b);
  check(
    /imposto devido seja zero/i.test(zero[1]) &&
      fullCap > 0 &&
      fullUpTo > 0 &&
      partialUpTo > fullUpTo &&
      coefficient > 0 &&
      Math.abs(constant - coefficient * partialUpTo) < 0.02,
    'limites ou fórmula da redução',
  );
  return { fullUpTo, fullCap, partialUpTo, a: constant, b: coefficient };
}

export function parseIrrf(html: string, year: number): IrrfRule {
  const page = content(html);
  const section = tableAfter(page, /^tabela de incidência mensal$/);
  const reductionSection = tableAfter(page, /^tabela de redução mensal$/);
  const rule = datedRule(section.prefix, irrfUrl(year));
  const reductionDate = datedRule(reductionSection.prefix, irrfUrl(year));
  check(
    rule.from.startsWith(String(year) + '-') && rule.from === reductionDate.from,
    'vigências do IRRF',
  );
  const [header, ...rows] = section.rows;
  check(
    header?.length === 3 &&
      /base de cálculo/i.test(header[0]) &&
      /alíquota/i.test(header[1]) &&
      /dedução/i.test(header[2]) &&
      rows.length === 5,
    'colunas ou quantidade de faixas do IRRF',
  );
  let previous = 0;
  let previousRate = -1;
  let previousDeduction = -1;
  const brackets = rows.map((row, index) => {
    check(row.length === 3, 'linha do IRRF');
    const upTo = readBound(row[0], previous, index === 0, index === rows.length - 1);
    const rate = percent(row[1]);
    const deduction = /^[-–—]$/.test(row[2]) ? 0 : singleMoney(row[2]);
    check(
      rate > previousRate && rate <= 1 && deduction > previousDeduction,
      'faixa progressiva do IRRF',
    );
    if (index === 0) check(rate === 0 && deduction === 0, 'isenção na primeira faixa');
    if (upTo !== null) previous = upTo;
    previousRate = rate;
    previousDeduction = deduction;
    return { upTo, rate, deduction };
  });
  const detail = htmlText(section.after.split(/<h[1-6]\b/i)[0]);
  const dependentDeduction = singleMoney(
    requireValue(
      /dedução mensal por dependente:\s*R\$\s*[\d.]+,\d{2}/i.exec(detail),
      'dedução mensal',
    )[0],
  );
  const simplifiedDiscount = singleMoney(
    requireValue(
      /limite mensal de desconto simplificado:\s*R\$\s*[\d.]+,\d{2}/i.exec(detail),
      'desconto simplificado',
    )[0],
  );
  check(dependentDeduction > 0 && simplifiedDiscount > 0, 'deduções positivas do IRRF');
  return {
    ...rule,
    brackets,
    dependentDeduction,
    simplifiedDiscount,
    reduction: parseReduction(reductionSection.rows),
  };
}

const dayBefore = (date: string) =>
  new Date(Date.parse(date) - 86_400_000).toISOString().slice(0, 10);

export function mergeDatedRule<T extends DatedRule>(published: T[], next: T): T[] {
  const ordered = [...published.filter((rule) => rule.from !== next.from), next].sort((a, b) =>
    a.from.localeCompare(b.from),
  );
  return ordered.map((rule, index) =>
    ordered[index + 1] && (!rule.through || rule.through >= ordered[index + 1].from)
      ? { ...rule, through: dayBefore(ordered[index + 1].from) }
      : rule,
  );
}

export function parseCltArticle(html: string, number: number): string {
  const paragraphs = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((p) =>
    htmlText(p[1].replace(/<s\b[^>]*>[\s\S]*?<\/s>/gi, '')),
  );
  const heading = new RegExp('^Art\\.\\s*' + number + '[.\\s-]', 'i');
  const next = new RegExp('^Art\\.\\s*' + (number + 1) + '[.\\s-]', 'i');
  const start = paragraphs.findIndex((p) => heading.test(p));
  const end = paragraphs.findIndex((p, index) => index > start && next.test(p));
  check(start !== -1 && end > start, 'art. ' + number + ' da CLT');
  return paragraphs.slice(start, end).filter(Boolean).join(' ');
}

async function fetchSource(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  check(response.ok && response.url === url, url + ' HTTP ' + response.status);
  return response;
}

async function readRules(): Promise<void> {
  const path = 'src/lib/tables/generated.json';
  const existing: Rules = JSON.parse(await readFile(path, 'utf8'));
  const inss = parseInss(await (await fetchSource(INSS_URL)).text());
  const year = Number(inss.from.slice(0, 4));
  const currentYear = Number(
    new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(),
  );
  check(year >= currentYear - 1 && year <= currentYear + 1, 'ano publicado pelo INSS');
  const years = new Set([year, currentYear]);
  const irrf = await Promise.all(
    [...years].map(async (current) =>
      parseIrrf(await (await fetchSource(irrfUrl(current))).text(), current),
    ),
  );
  const proposed = {
    inss: mergeDatedRule(existing.inss, inss),
    irrf: irrf.reduce(mergeDatedRule, existing.irrf),
  };
  if (isDeepStrictEqual(existing, proposed)) {
    console.log('Tabelas oficiais sem alterações.');
    return;
  }
  const changed = {
    inss: { published: existing.inss, proposed: proposed.inss },
    irrf: { published: existing.irrf, proposed: proposed.irrf },
  };
  console.log(JSON.stringify(changed, null, 2));
  if (process.argv.includes('--write'))
    await writeFile(path, JSON.stringify(proposed, null, 2) + '\n');
}

async function checkArticle() {
  const response = await fetchSource(CLT_URL);
  const charset =
    /charset=([^;\s]+)/i.exec(response.headers.get('content-type') ?? '')?.[1] ?? 'utf-8';
  const html = new TextDecoder(charset).decode(await response.arrayBuffer());
  const expected = JSON.parse(await readFile('scripts/clt-articles.json', 'utf8')) as Record<
    string,
    string
  >;

  for (const [number, published] of Object.entries(expected)) {
    const current = parseCltArticle(html, Number(number));
    if (current === published) {
      console.log('Art. ' + number + ' da CLT sem alterações.');
      continue;
    }
    const message = 'O art. ' + number + ' da CLT precisa de revisão editorial. Fonte ' + CLT_URL;
    const report = [
      message,
      '',
      'Texto de referência',
      '',
      published,
      '',
      'Texto atual',
      '',
      current,
      '',
    ].join('\n');
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) await writeFile(summary, report, { flag: 'a' });
    if (process.env.GITHUB_ACTIONS) console.log('::warning::' + message);
    else console.warn(report);
  }
}

if (import.meta.main) {
  try {
    if (process.argv.includes('--article')) await checkArticle();
    else await readRules();
  } catch (reason) {
    console.error(reason);
    process.exitCode = 1;
  }
}

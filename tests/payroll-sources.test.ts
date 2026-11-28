import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  INSS_URL,
  irrfUrl,
  mergeDatedRule,
  parseCltArticle,
  parseInss,
  parseIrrf,
} from '../scripts/check-payroll-sources';

const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/payroll/${name}.html`, import.meta.url), 'utf8');

describe('official payroll sources', () => {
  test('reads the employee table and checks the other categories are never substituted', () => {
    const html = fixture('inss');
    const rule = parseInss(html);
    expect(rule).toMatchObject({
      from: '2026-01-01',
      through: '2026-12-31',
      source: INSS_URL,
      brackets: [
        { upTo: 1621, rate: 0.075 },
        { upTo: 2902.84, rate: 0.09 },
        { upTo: 4354.27, rate: 0.12 },
        { upTo: 8475.55, rate: 0.14 },
      ],
    });
    expect(() =>
      parseInss(html.replace('Empregado Doméstico', 'Contribuinte Individual')),
    ).toThrow();
    expect(() => parseInss(html.replace('<td>12%</td>', ''))).toThrow();
    const restyled = html.replaceAll('class="plain"', ' data-display="other"');
    expect(parseInss(restyled)).toEqual(rule);
  });

  test('reads only the monthly income tax tables and validates required values', () => {
    const html = fixture('irrf');
    const rule = parseIrrf(html, 2026);
    expect(rule).toMatchObject({
      from: '2026-01-01',
      through: '2026-12-31',
      source: irrfUrl(2026),
      dependentDeduction: 189.59,
      simplifiedDiscount: 607.2,
      brackets: [
        { upTo: 2428.8, rate: 0, deduction: 0 },
        { upTo: 2826.65, rate: 0.075, deduction: 182.16 },
        { upTo: 3751.05, rate: 0.15, deduction: 394.16 },
        { upTo: 4664.68, rate: 0.225, deduction: 675.49 },
        { upTo: null, rate: 0.275, deduction: 908.73 },
      ],
      reduction: { fullUpTo: 5000, fullCap: 312.89, partialUpTo: 7350, a: 978.62, b: 0.133145 },
    });
    expect(() => parseIrrf(html.replace('Tabela de Redução Mensal', ''), 2026)).toThrow();
    expect(() => parseIrrf(html.replace('R$ 908,73', ''), 2026)).toThrow();
    expect(() =>
      parseIrrf(html.replace('Tabela de Incidência Anual', 'Tabela de Incidência Mensal'), 2026),
    ).toThrow();
    expect(() =>
      parseIrrf(html.replace('A partir janeiro de 2026', 'A partir fevereiro de 2026'), 2026),
    ).toThrow();
    expect(parseIrrf(html.replace('312,89', '315,00'), 2026).reduction?.fullCap).toBe(315);
    expect(() => parseIrrf(html, 2027)).toThrow();
  });

  test('proposes a real bracket change only once and preserves past dates', () => {
    const html = fixture('inss');
    const current = parseInss(html);
    const next = parseInss(html.replace('8.475,55', '8.575,55'));
    const proposed = mergeDatedRule([current], next);
    expect(proposed).toEqual([next]);
    expect(mergeDatedRule(proposed, next)).toEqual(proposed);

    const midyear = { ...next, from: '2026-07-01' };
    expect(mergeDatedRule([current], midyear)).toEqual([
      { ...current, through: '2026-06-30' },
      midyear,
    ]);
  });

  test('isolates the consolidated article and ignores nested markup and whitespace', () => {
    const html =
      '<p>Art. 461 - Anterior.</p><p>Art. 462 - Desconto.</p><p>§ 1º - Dano.</p><p>Art. 463 - Próximo.</p>';
    expect(parseCltArticle(html, 462)).toBe('Art. 462 - Desconto. § 1º - Dano.');
    expect(parseCltArticle(html.replace('Desconto.', '<b>Desconto.</b>'), 462)).toBe(
      parseCltArticle(html, 462),
    );
    expect(() => parseCltArticle(html.replace('Art. 463', 'Art. 464'), 462)).toThrow();
  });
});

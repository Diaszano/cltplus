import { expect, test } from 'bun:test';
import { holidayCoverageReport } from '../scripts/report-holiday-coverage';

test('reports every municipality with its year and honest partial coverage', () => {
  const report = holidayCoverageReport(2027);
  const aguas = report.find((entry) => entry.id === '3500600');
  expect(report.length).toBeGreaterThan(5500);
  expect(aguas?.year).toBe(2027);
  expect(aguas?.status).toBe('parcial');
  expect(aguas?.coverage).toContain('Feriados municipais ainda não cadastrados');
});

test('rejects invalid reporting years', () => {
  expect(() => holidayCoverageReport(0)).toThrow();
  expect(() => holidayCoverageReport(2027.5)).toThrow();
});

test('does not report state rules before their effective year', () => {
  expect(holidayCoverageReport(1996).find((entry) => entry.id === '3500600')?.coverage).toContain(
    'Feriados estaduais e municipais ainda não cadastrados',
  );
  expect(holidayCoverageReport(2007).find((entry) => entry.id === '3301702')?.coverage).toContain(
    'Feriados estaduais e municipais ainda não cadastrados',
  );
});

test('the report records the available source URLs for the requested city and year', () => {
  const entries = holidayCoverageReport(2026);
  expect(entries.find((entry) => entry.id === '3509502')?.sources).toContain(
    'https://portal-adm.campinas.sp.gov.br/sites/default/files/publicacoes-dom/dom/1796221351420113514217962215.pdf',
  );
  expect(entries.find((entry) => entry.id === '1200401')?.sources).toContain(
    'https://www.sirc.gov.br/feriados-e-indisponibilidades-sirc/',
  );
});

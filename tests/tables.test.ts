import { expect, test } from 'bun:test';
import {
  canEstimate,
  hasOfficialRules,
  ruleAt,
  rulesFor,
  samplePeriod,
  tablesYearOn,
} from '../src/lib/tables';

test('selects contribution and withholding independently', () => {
  const { inss, irrf } = rulesFor('2025-12', '2026-01-05');
  expect(inss).toBeNull();
  expect(irrf?.from).toBe('2026-01-01');
  expect(rulesFor('2026-01', '2025-12-31').inss?.from).toBe('2026-01-01');
  expect(rulesFor('2026-01', '2025-12-31').irrf).toBeNull();
});

test('does not apply a rule to an invalid calendar date', () => {
  expect(rulesFor('2026-02', '2026-02-30').irrf).toBeNull();
});

test('selects a new version within the same year and detects gaps', () => {
  const source = 'https://www.gov.br/';
  const may = { from: '2026-05-01', through: '2026-05-31', source };
  const june = { from: '2026-06-01', through: '2026-06-30', source };
  expect(ruleAt([june, may], '2026-05-31')).toBe(may);
  expect(ruleAt([june, may], '2026-06-01')).toBe(june);
  expect(ruleAt([june, may], '2026-07-01')).toBeNull();
});

test('reports the newest table year in effect, never a year without tables', () => {
  expect(tablesYearOn('2026-11-30')).toBe(2026);
  expect(tablesYearOn('2027-03-01')).toBe(2026);
  expect(tablesYearOn('2025-06-01')).toBe(2026);
});

test('samples the current month, or December of the newest table year', () => {
  expect(samplePeriod('2026-11-30')).toEqual({
    year: 2026,
    competence: '2026-11',
    paidOn: '2026-11-30',
    label: 'novembro de 2026',
  });
  expect(samplePeriod('2027-02-10')).toEqual({
    year: 2026,
    competence: '2026-12',
    paidOn: '2026-12-31',
    label: 'dezembro de 2026',
  });
});

test('estimates only periods after the newest official table', () => {
  const official = { competence: '2026-06', paidOn: '2026-07-05' };
  expect(hasOfficialRules(official)).toBe(true);
  expect(canEstimate(official)).toBe(true);
  const future = { competence: '2027-01', paidOn: '2027-02-05' };
  expect(hasOfficialRules(future)).toBe(false);
  expect(canEstimate(future)).toBe(true);
  // payment already in the new year, competence still official
  expect(canEstimate({ competence: '2026-12', paidOn: '2027-01-05' })).toBe(true);
  // before the first official table, or not a real date: stays unavailable
  expect(canEstimate({ competence: '2025-06', paidOn: '2025-07-05' })).toBe(false);
  expect(canEstimate({ competence: '2025-12', paidOn: '2026-01-05' })).toBe(false);
  expect(canEstimate({ competence: '2027-01', paidOn: '2027-02-30' })).toBe(false);
});

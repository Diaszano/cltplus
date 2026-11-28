import { expect, test } from 'bun:test';
import { ruleAt, rulesFor } from '../src/lib/tables';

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

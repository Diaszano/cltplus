import { expect, test } from 'bun:test';
import { validateVerifiedHolidays } from '../scripts/validate-verified-holidays';

const cityIds = new Set(['3509502']);
const entry = {
  city: '3509502',
  source: 'https://example.gov.br/lei',
  holidays: [['2027-12-08', 'Padroeira']],
};

test('accepts valid dates and sources for known municipalities', () => {
  expect(() => validateVerifiedHolidays([entry], cityIds)).not.toThrow();
});

test('rejects invalid dates, cities, missing sources and duplicates', () => {
  expect(() => validateVerifiedHolidays([{ ...entry, city: '9999999' }], cityIds)).toThrow();
  expect(() => validateVerifiedHolidays([{ ...entry, source: '' }], cityIds)).toThrow();
  expect(() =>
    validateVerifiedHolidays([{ ...entry, holidays: [['2027-02-30', 'Erro']] }], cityIds),
  ).toThrow();
  expect(() => validateVerifiedHolidays([entry, entry], cityIds)).toThrow();
});

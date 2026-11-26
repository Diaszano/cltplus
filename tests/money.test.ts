import { expect, test } from 'bun:test';
import { formatBRL, parseBRL, round2 } from '../src/lib/money';

test('round2', () => {
  expect(round2(121.575)).toBe(121.58);
  expect(round2(385.10475)).toBe(385.10);
  expect(round2(-0.004)).toBe(0);
});

test('formatBRL', () => {
  expect(formatBRL(4327.65)).toBe('R$ 4.327,65');
});

test('parseBRL', () => {
  expect(parseBRL('4.500,00')).toBe(4500);
  expect(parseBRL('4500')).toBe(4500);
  expect(parseBRL('4500,5')).toBe(4500.5);
  expect(parseBRL('R$ 1.621')).toBe(1621);
  expect(parseBRL('')).toBeNull();
  expect(parseBRL('abc')).toBeNull();
  expect(parseBRL('-10')).toBeNull();
});

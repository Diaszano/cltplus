import { expect, test } from 'bun:test';
import { formatBRL, formatInputValue, parseBRL, parseHours, round2 } from '../src/lib/money';

test('round2', () => {
  expect(round2(121.575)).toBe(121.58);
  expect(round2(385.10475)).toBe(385.10);
  expect(round2(-0.004)).toBe(0);
  expect(round2(1.005)).toBe(1.01);
  expect(round2(2.675)).toBe(2.68);
  expect(round2(12157.5 / 100)).toBe(121.58);
});

test('formatBRL', () => {
  expect(formatBRL(4327.65)).toBe('R$\u00a04.327,65');
});

test('parseBRL', () => {
  expect(parseBRL('4.500,00')).toBe(4500);
  expect(parseBRL('4500')).toBe(4500);
  expect(parseBRL('4500,5')).toBe(4500.5);
  expect(parseBRL('R$ 1.621')).toBe(1621);
  expect(parseBRL('4500.5')).toBe(4500.5);
  expect(parseBRL('4500.50')).toBe(4500.5);
  expect(parseBRL('1.50')).toBe(1.5);
  expect(parseBRL('4.500.00')).toBeNull();
  expect(parseBRL('1.2.3')).toBeNull();
  expect(parseBRL('')).toBeNull();
  expect(parseBRL('abc')).toBeNull();
  expect(parseBRL('-10')).toBeNull();
});

test('formatBRL uses the real minus sign for negatives', () => {
  expect(formatBRL(-178.19)).toBe('−R$ 178,19');
});

test('parseHours', () => {
  expect(parseHours('10')).toBe(10);
  expect(parseHours('10,5')).toBe(10.5);
  expect(parseHours('10.25')).toBe(10.25);
  expect(parseHours('10:30')).toBe(10.5);
  expect(parseHours('0:15')).toBe(0.25);
  expect(parseHours('')).toBeNull();
  expect(parseHours('10:60')).toBeNull();
  expect(parseHours('-2')).toBeNull();
  expect(parseHours('abc')).toBeNull();
});

test('formatInputValue', () => {
  expect(formatInputValue('4500', 'money')).toBe('4.500,00');
  expect(formatInputValue('4500.5', 'money')).toBe('4.500,50');
  expect(formatInputValue('150,5', 'money')).toBe('150,50');
  expect(formatInputValue('', 'money', 'keep')).toBe('');
  expect(formatInputValue('', 'money', 'zero')).toBe('0,00');
  expect(formatInputValue('abc', 'money')).toBe('abc');

  expect(formatInputValue('6,0', 'percent')).toBe('6');
  expect(formatInputValue('6.5', 'percent')).toBe('6,5');
  expect(formatInputValue('', 'percent', 'zero')).toBe('0');

  expect(formatInputValue('10,50', 'hours')).toBe('10,5');
  expect(formatInputValue('10.25', 'hours')).toBe('10,25');
  expect(formatInputValue('08:30', 'hours')).toBe('8:30');
  expect(formatInputValue('10:60', 'hours')).toBe('10:60');

  expect(formatInputValue('05', 'integer')).toBe('5');
  expect(formatInputValue('5,5', 'integer')).toBe('5,5');
  expect(formatInputValue('', 'integer', 'zero')).toBe('0');
  expect(formatInputValue('', 'integer', 'keep')).toBe('');
});

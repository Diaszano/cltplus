import { expect, test } from 'bun:test';
import { tablesFor } from '../src/lib/tables';
import { calcInss } from '../src/lib/inss';

test('calcInss progressive with ceiling', () => {
  const t = tablesFor(2026).tables;
  expect(calcInss(1621, t)).toBe(121.58);
  expect(calcInss(4500, t)).toBe(431.51);
  expect(calcInss(5300, t)).toBe(543.51);
  expect(calcInss(6000, t)).toBe(641.51);
  expect(calcInss(8475.55, t)).toBe(988.09);
  expect(calcInss(20000, t)).toBe(988.09);
  expect(calcInss(0, t)).toBe(0);
});

test('tablesFor falls back', () => {
  const t = tablesFor(2026).tables;
  expect(tablesFor(2027)).toEqual({ tables: t, fallback: true });
  expect(tablesFor(2026).fallback).toBe(false);
});

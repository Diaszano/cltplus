import { expect, test } from 'bun:test';
import { tablesFor } from '../src/lib/tables';
import { calcInss, traceInss } from '../src/lib/inss';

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

test('traceInss shows only amounts subject to each rate', () => {
  const tables = tablesFor(2026).tables;
  expect(traceInss(2000, tables)).toEqual({
    total: 155.69,
    brackets: [
      { base: 1621, rate: 0.075, tax: 121.58 },
      { base: 379, rate: 0.09, tax: 34.11 },
    ],
  });
  expect(traceInss(0, tables)).toEqual({ total: 0, brackets: [] });
});

test('traceInss reconciles the cents shown per bracket with the capped total', () => {
  const tables = tablesFor(2026).tables;
  const trace = traceInss(20_000, tables);
  const taxCents = trace.brackets.reduce((sum, bracket) => sum + Math.round(bracket.tax * 100), 0);
  const baseCents = trace.brackets.reduce(
    (sum, bracket) => sum + Math.round(bracket.base * 100),
    0,
  );
  expect(taxCents).toBe(98_809);
  expect(baseCents).toBe(847_555);
  expect(trace.total).toBe(calcInss(20_000, tables));
});

test('tablesFor falls back', () => {
  const t = tablesFor(2026).tables;
  expect(tablesFor(2027)).toEqual({ tables: t, fallback: true });
  expect(tablesFor(2026).fallback).toBe(false);
});

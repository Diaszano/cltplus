import { expect, test } from 'bun:test';
import { SIMPLES_ESTIMATE_LIMIT, simplesEffectiveRate } from '../src/lib/simples';

// LC 123/2006, Anexos III and V: effective rate = (revenue × nominal rate − deduction) ÷ revenue
test('Anexo III: first bracket is the nominal 6%, then the deduction pulls the rate down', () => {
  expect(simplesEffectiveRate(120_000, 'III')).toBe(6);
  expect(simplesEffectiveRate(180_000, 'III')).toBe(6);
  expect(simplesEffectiveRate(360_000, 'III')).toBe(8.6); // (360000 × 11.2% − 9360) ÷ 360000
  expect(simplesEffectiveRate(720_000, 'III')).toBe(11.05);
  expect(simplesEffectiveRate(1_800_000, 'III')).toBe(14.02);
  expect(simplesEffectiveRate(3_600_000, 'III')).toBe(17.51);
});

test('Anexo V: starts at 15.5%', () => {
  expect(simplesEffectiveRate(120_000, 'V')).toBe(15.5);
  expect(simplesEffectiveRate(360_000, 'V')).toBe(16.75); // (360000 × 18% − 4500) ÷ 360000
  expect(simplesEffectiveRate(720_000, 'V')).toBe(18.13);
});

test('the rate is continuous across a bracket boundary, then grows inside the bracket', () => {
  expect(simplesEffectiveRate(180_000.01, 'III')).toBe(6); // the deduction makes up the jump
  expect(simplesEffectiveRate(200_000, 'III')).toBe(6.52); // (200000 × 11.2% − 9360) ÷ 200000
});

test('no estimate without revenue or above the limit it covers', () => {
  for (const bad of [0, -1, Number.NaN]) expect(simplesEffectiveRate(bad, 'III')).toBeNull();
  expect(SIMPLES_ESTIMATE_LIMIT).toBe(3_600_000);
  expect(simplesEffectiveRate(3_600_000.01, 'V')).toBeNull();
});

import { expect, test } from 'bun:test';
import { differenceInCents } from '../src/lib/payslip';

test('keeps empty, zero and positive differences separate', () => {
  expect(differenceInCents(null, 10000)).toBeNull();
  expect(differenceInCents(0, 10000)).toBe(-10000);
  expect(differenceInCents(10000, 10000)).toBe(0);
  expect(differenceInCents(18000, 10000)).toBe(8000);
});

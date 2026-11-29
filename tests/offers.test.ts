import { expect, test } from 'bun:test';
import { compareOffers } from '../src/lib/offers';
import { calcNetSalary } from '../src/lib/net-salary';

const period = { competence: '2026-06', paidOn: '2026-07-03' };
const offer = { salary: 3225, benefits: 400, deductions: 150, dependents: 0 };

test('identical offers have zero difference in each monthly value', () => {
  const rows = compareOffers(offer, { ...offer }, period)!;
  expect(rows.map((row) => row.difference)).toEqual([0, 0, 0]);
  expect(rows.map((row) => row.a)).toEqual([2799.4, 400, 3199.4]);
});

test('measures B minus A and keeps benefits outside taxable pay', () => {
  const b = { ...offer, salary: 8000, benefits: 99.99, deductions: 0, dependents: 2 };
  const payroll = calcNetSalary({
    baseSalary: b.salary,
    dependents: b.dependents,
    year: 2026,
    period,
    earnings: [],
    deductions: [],
  });
  const rows = compareOffers(offer, b, period)!;
  expect(rows[0].b).toBe(payroll.net);
  expect(rows[1].difference).toBe(-300.01);
  expect(rows[2].difference).toBeCloseTo(rows[0].difference - 300.01, 2);
});

test('withholds comparison when either tax date lacks coverage', () => {
  expect(compareOffers(offer, offer, { ...period, competence: '2000-01' })).toBeNull();
  expect(compareOffers(offer, offer, { ...period, paidOn: '2000-01-03' })).toBeNull();
});

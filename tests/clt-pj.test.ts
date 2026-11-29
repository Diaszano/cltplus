import { expect, test } from 'bun:test';
import { annualClt, annualPj, equivalentClt, equivalentPj, packageValue } from '../src/lib/clt-pj';
import { calcNetSalary } from '../src/lib/net-salary';
import { calcThirteenth } from '../src/lib/thirteenth';
import { calcVacation } from '../src/lib/vacation';
import { round2 } from '../src/lib/money';

const clt = { salary: 5000, benefits: 500, benefitMonths: 11, deductions: 100, dependents: 1 };
const pj = { invoice: 10000, months: 11, rate: 10, costs: 500, charges: 0, benefits: 0 };
const year = 2026;
const period = { competence: '2026-12', paidOn: '2026-12-31' };

test('CLT includes eleven regular payments, vacation and full thirteenth', () => {
  const base = { salary: clt.salary, dependents: clt.dependents, averageExtras: 0, year, period };
  const monthly = calcNetSalary({ ...base, baseSalary: clt.salary, earnings: [], deductions: [] });
  const vacation = calcVacation({ ...base, days: 30, soldDays: 0 });
  const thirteenth = calcThirteenth({ ...base, monthsWorked: 12 });
  const result = annualClt(clt, year)!;
  expect(result.cash).toBe(round2(monthly.net * 11 + vacation.net + thirteenth.totalNet - 1200));
  expect(result.benefits).toBe(5500);
  expect(annualClt({ ...clt, benefitMonths: 12 }, year)!.benefits).toBe(6000);
  expect(result.fgts).toBe(5333.33);
  expect(packageValue(result, true)).toBe(round2(result.cash + 5500 + result.fgts));
  expect(annualClt(clt, 2025)).toBeNull();
});

test('PJ charges fixed costs and personal taxes over twelve months', () => {
  expect(annualPj(pj).cash).toBe(93000);
  expect(annualPj({ ...pj, months: 1, invoice: 100, charges: 200, benefits: 600 })).toMatchObject({
    cash: -8310,
    benefits: 7200,
  });
  expect(equivalentPj(pj, 93000)).toBe(10000);
  expect(annualPj({ ...pj, invoice: 9999.99 }).cash).toBeLessThan(93000);
  expect(equivalentPj({ ...pj, months: 1, rate: 99.99, costs: 0 }, 0.01)).toBe(50.01);
  expect(equivalentPj({ ...pj, rate: 100 }, 93000)).toBeNull();
});

test('CLT inverse reaches its target at the earliest cent around relevant thresholds', () => {
  for (const salary of [
    0.01, 2121.99, 3749.99, 3750, 5000, 5000.01, 7350, 7350.01, 8475.55, 19000,
  ]) {
    for (const includeFgts of [false, true]) {
      const target = packageValue(annualClt({ ...clt, salary }, year)!, includeFgts);
      const amount = equivalentClt(clt, year, target, includeFgts)!;
      expect(amount).toBeLessThanOrEqual(salary);
      expect(
        packageValue(annualClt({ ...clt, salary: amount }, year)!, includeFgts),
      ).toBeGreaterThanOrEqual(target);
      if (amount > 0.01) {
        expect(
          packageValue(annualClt({ ...clt, salary: round2(amount - 0.01) }, year)!, includeFgts),
        ).toBeLessThan(target);
      }
    }
  }
  expect(equivalentClt(clt, year, 1e10, false)).toBeNull();
});

import { calcInss } from './inss';
import { round2 } from './money';
import { calcNetSalary } from './net-salary';
import { canEstimate, tablesForPeriod, type TaxTables } from './tables';
import { calcThirteenth } from './thirteenth';
import { calcVacation } from './vacation';

export type CltPackage = {
  salary: number;
  benefits: number;
  benefitMonths: number;
  deductions: number;
  dependents: number;
};
export type PjPackage = {
  invoice: number;
  months: number;
  rate: number;
  costs: number;
  charges: number;
  benefits: number;
};

export const maxMonthlyAmount = 1_000_000;
const cents = (value: number) => Math.round(value * 100);

export function annualTaxPeriod(year: number) {
  return { competence: `${year}-12`, paidOn: `${year}-12-31` };
}

export function packageValue(
  result: { cash: number; benefits: number; fgts?: number },
  fgts: boolean,
) {
  return round2(result.cash + result.benefits + (fgts ? (result.fgts ?? 0) : 0));
}

function cltGross(salary: number) {
  return round2(salary + round2(salary / 3));
}

// Lei 8.036/1990, art. 15: 8% on pay and 13th salary. Taken vacation includes the one-third bonus.
function annualFgts(salary: number, vacationGross: number) {
  return round2(12 * round2(salary * 0.08) + round2(vacationGross * 0.08));
}

export function annualClt(input: CltPackage, year: number) {
  const period = annualTaxPeriod(year);
  const { fallback } = tablesForPeriod(year, period);
  if (fallback && !canEstimate(period)) return null;
  const { salary, dependents } = input;
  const base = { salary, dependents, year, period, averageExtras: 0 };
  const monthly = calcNetSalary({ ...base, baseSalary: salary, earnings: [], deductions: [] });
  const vacation = calcVacation({ ...base, days: 30, soldDays: 0 });
  const thirteenth = calcThirteenth({ ...base, monthsWorked: 12 });
  const regularNet = round2(monthly.net * 11);
  const deductions = round2(input.deductions * 12);
  return {
    regularNet,
    vacationNet: vacation.net,
    thirteenthNet: thirteenth.totalNet,
    deductions,
    cash: round2(regularNet + vacation.net + thirteenth.totalNet - deductions),
    benefits: round2(input.benefits * input.benefitMonths),
    fgts: annualFgts(salary, vacation.gross),
  };
}

export function annualPj(input: PjPackage) {
  const revenue = cents(input.invoice) * input.months;
  const tax = Math.floor((revenue * cents(input.rate) + 5000) / 10000);
  const costs = cents(input.costs) * 12;
  const charges = cents(input.charges) * 12;
  return {
    revenue: revenue / 100,
    tax: tax / 100,
    costs: costs / 100,
    charges: charges / 100,
    cash: (revenue - tax - costs - charges) / 100,
    benefits: round2(input.benefits * 12),
  };
}

export function equivalentPj(input: PjPackage, target: number): number | null {
  if (packageValue(annualPj({ ...input, invoice: 0.01 }), false) >= target) return 0.01;
  const slope = input.months * (10000 - cents(input.rate));
  if (slope === 0) return null;
  const needed =
    cents(target) + 12 * (cents(input.costs) + cents(input.charges) - cents(input.benefits));
  // Net revenue must strictly exceed needed minus half a cent because tax rounds up at ties.
  const invoice = Math.max(1, Math.floor((10000 * needed - 5000) / slope) + 1) / 100;
  return invoice <= maxMonthlyAmount &&
    packageValue(annualPj({ ...input, invoice }), false) >= target
    ? invoice
    : null;
}

function minimumBracketTax(low: number, high: number, tables: TaxTables) {
  let minimum = Infinity;
  let previous = -Infinity;
  for (const { upTo, rate, deduction } of tables.irrf) {
    const end = upTo ?? Infinity;
    if (end >= low && previous <= high) {
      minimum = Math.min(minimum, Math.max(0, rate * Math.max(low, previous) - deduction));
    }
    previous = end;
  }
  return minimum;
}

function minimumWithholding(low: number, high: number, dependents: number, tables: TaxTables) {
  const lowInss = calcInss(low, tables);
  const highInss = calcInss(high, tables);
  const dependentDiscount = dependents * tables.dependentDeduction;
  const beforeReduction = Math.min(
    minimumBracketTax(
      low - highInss - dependentDiscount,
      high - lowInss - dependentDiscount,
      tables,
    ),
    minimumBracketTax(low - tables.simplifiedDiscount, high - tables.simplifiedDiscount, tables),
  );
  const rule = tables.reduction;
  let maximumReduction = 0;
  if (rule) {
    if (low <= rule.fullUpTo) maximumReduction = rule.fullCap ?? Infinity;
    if (low <= rule.partialUpTo && high > rule.fullUpTo) {
      maximumReduction = Math.max(maximumReduction, rule.a - rule.b * Math.max(low, rule.fullUpTo));
    }
  }
  return lowInss + round2(Math.max(0, beforeReduction - maximumReduction));
}

export function equivalentClt(
  input: CltPackage,
  year: number,
  target: number,
  includeFgts: boolean,
): number | null {
  const period = annualTaxPeriod(year);
  const { tables, fallback } = tablesForPeriod(year, period);
  if (fallback && !canEstimate(period)) return null;
  const targetCents = cents(target);
  const fixed = round2(input.benefits * input.benefitMonths) - round2(input.deductions * 12);

  // Bound each bracket intersecting the salary range. Pruning only on an upper bound keeps
  // the first qualifying cent even when withheld amounts jump at a bracket or reduction limit.
  function search(first: number, last: number): number | null {
    if (first === last) {
      const result = annualClt({ ...input, salary: first / 100 }, year)!;
      return cents(packageValue(result, includeFgts)) >= targetCents ? first / 100 : null;
    }
    const lowSalary = first / 100;
    const highSalary = last / 100;
    const lowVacation = cltGross(lowSalary);
    const highVacation = cltGross(highSalary);
    const bound =
      fixed +
      12 * (highSalary - minimumWithholding(lowSalary, highSalary, input.dependents, tables)) +
      highVacation -
      minimumWithholding(lowVacation, highVacation, input.dependents, tables) +
      (includeFgts ? annualFgts(highSalary, highVacation) : 0);
    if (cents(bound) < targetCents) return null;
    const middle = Math.floor((first + last) / 2);
    return search(first, middle) ?? search(middle + 1, last);
  }
  return search(1, cents(maxMonthlyAmount));
}

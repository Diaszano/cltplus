import { round2 } from './money';
import type { TaxTables } from './tables';

export function calcInss(base: number, t: TaxTables): number {
  return traceInss(base, t).total;
}

export function traceInss(
  base: number,
  t: TaxTables,
): { total: number; brackets: { base: number; rate: number; tax: number }[] } {
  const brackets: { base: number; rate: number; tax: number }[] = [];
  let previousLimit = 0;
  let unroundedTotal = 0;
  let total = 0;
  for (const { upTo, rate } of t.inss) {
    if (!(base > previousLimit)) break;
    const bracketBase = Math.min(base, upTo) - previousLimit;
    unroundedTotal += bracketBase * rate;
    const nextTotal = round2(unroundedTotal);
    // Round cumulative amounts so the displayed brackets sum to the tax withheld.
    brackets.push({ base: round2(bracketBase), rate, tax: round2(nextTotal - total) });
    total = nextTotal;
    previousLimit = upTo;
  }
  return { total, brackets };
}

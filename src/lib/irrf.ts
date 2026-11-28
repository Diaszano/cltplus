import { round2 } from './money';
import type { TaxTables } from './tables';

type Input = { taxableIncome: number; inss: number; dependents: number; alimony: number };

function tableTax(base: number, t: TaxTables) {
  const b = t.irrf.find((x) => x.upTo === null || base <= x.upTo)!;
  return { rate: b.rate, deduction: b.deduction, tax: Math.max(0, b.rate * base - b.deduction) };
}

export function calcIrrf(i: Input, t: TaxTables) {
  const legalBase = i.taxableIncome - i.inss - i.dependents * t.dependentDeduction - i.alimony;
  const simplifiedBase = i.taxableIncome - t.simplifiedDiscount;
  const legal = tableTax(legalBase, t);
  const simplified = tableTax(simplifiedBase, t);
  const method = simplified.tax < legal.tax ? 'simplified' : 'legal';
  const bracket = method === 'legal' ? legal : simplified;
  const table = bracket.tax;

  let reduction = 0;
  if (t.reduction) {
    const { fullUpTo, fullCap, partialUpTo, a, b } = t.reduction;
    if (i.taxableIncome <= fullUpTo) reduction = Math.min(table, fullCap ?? table);
    else if (i.taxableIncome <= partialUpTo)
      reduction = Math.max(0, Math.min(table, a - b * i.taxableIncome));
  }

  const tax = round2(table - reduction);
  const beforeReduction = round2(table);
  return {
    tax,
    method,
    reduction: round2(beforeReduction - tax),
    legalBase,
    simplifiedBase,
    beforeReduction,
    rate: bracket.rate,
    bracketDeduction: bracket.deduction,
  };
}

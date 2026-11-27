import { round2 } from './money';
import type { TaxTables } from './tables';

type Input = { taxableIncome: number; inss: number; dependents: number; alimony: number };

function tableTax(base: number, t: TaxTables): number {
  const b = t.irrf.find((x) => x.upTo === null || base <= x.upTo)!;
  return Math.max(0, b.rate * base - b.deduction);
}

export function calcIrrf(
  i: Input,
  t: TaxTables,
): { tax: number; method: 'legal' | 'simplified'; reduction: number } {
  const legal = tableTax(
    i.taxableIncome - i.inss - i.dependents * t.dependentDeduction - i.alimony,
    t,
  );
  const simplified = tableTax(i.taxableIncome - t.simplifiedDiscount, t);
  const method = simplified < legal ? 'simplified' : 'legal';
  const table = Math.min(legal, simplified);

  const { fullUpTo, partialUpTo, a, b } = t.reduction;
  let reduction = 0;
  if (i.taxableIncome <= fullUpTo) reduction = table;
  else if (i.taxableIncome <= partialUpTo)
    reduction = Math.max(0, Math.min(table, a - b * i.taxableIncome));

  return { tax: round2(table - reduction), method, reduction: round2(reduction) };
}

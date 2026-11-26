import { tables2026 } from './2026';

export type TaxTables = {
  year: number;
  inss: { upTo: number; rate: number }[];
  irrf: { upTo: number | null; rate: number; deduction: number }[];
  dependentDeduction: number;
  simplifiedDiscount: number;
  reduction: { fullUpTo: number; partialUpTo: number; a: number; b: number };
};

const all: TaxTables[] = [tables2026].sort((a, b) => a.year - b.year);

export function tablesFor(year: number): { tables: TaxTables; fallback: boolean } {
  const tables = all.filter((t) => t.year <= year).at(-1) ?? all[0];
  return { tables, fallback: tables.year !== year };
}

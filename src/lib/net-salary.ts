import { round2 } from './money';
import { tablesFor } from './tables';
import { calcInss } from './inss';
import { calcIrrf } from './irrf';

export type Item = { name: string; mode: 'value' | 'percent'; amount: number; kind?: 'transport' | 'alimony' | 'other' };

const VT_ERROR = 'O máximo que a empresa pode descontar é 6%.';

export function calcNetSalary(i: { baseSalary: number; earnings: Item[]; deductions: Item[]; dependents: number; year: number }) {
  const { tables, fallback } = tablesFor(i.year);
  const val = (it: Item, base: number) => round2(it.mode === 'percent' ? (base * it.amount) / 100 : it.amount);
  const errors: Record<string, string> = {};
  const earnings = i.earnings.map((e) => ({ name: e.name, value: val(e, i.baseSalary) }));
  const gross = round2(i.baseSalary + earnings.reduce((s, e) => s + e.value, 0));
  // VT % is over the base salary (Lei 7.418); every other % deduction is over the gross
  const deductions = i.deductions.map((d, idx) => {
    let value = val(d, d.kind === 'transport' ? i.baseSalary : gross);
    if (d.kind === 'transport') {
      const cap = round2(i.baseSalary * 0.06);
      if (value > cap) { value = cap; errors[String(idx)] = VT_ERROR; }
    }
    return { name: d.name, value };
  });
  const inss = calcInss(gross, tables);
  const alimony = deductions.reduce((s, d, idx) => (i.deductions[idx].kind === 'alimony' ? s + d.value : s), 0);
  const { tax: irrf } = calcIrrf({ taxableIncome: gross, inss, dependents: i.dependents, alimony }, tables);
  const net = round2(gross - inss - irrf - deductions.reduce((s, d) => s + d.value, 0));
  return { gross, earnings, inss, irrf, deductions, net, tableYear: tables.year, fallback, errors };
}

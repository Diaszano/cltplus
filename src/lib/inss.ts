import { round2 } from './money';
import type { TaxTables } from './tables';

export function calcInss(base: number, t: TaxTables): number {
  let prev = 0;
  let total = 0;
  for (const { upTo, rate } of t.inss) {
    if (base > prev) total += (Math.min(base, upTo) - prev) * rate;
    prev = upTo;
  }
  return round2(total);
}

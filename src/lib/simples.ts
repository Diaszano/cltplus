import { round2 } from './money';

export type SimplesAnnex = 'III' | 'V';

type Bracket = { upTo: number; rate: number; deduction: number };

// Lei Complementar 123/2006, Anexos III and V (redação da LC 155/2016), services. The 6th bracket
// (3.6 to 4.8 million) is left out: there ISS is collected outside the Simples guide.
const brackets: Record<SimplesAnnex, Bracket[]> = {
  III: [
    { upTo: 180_000, rate: 6, deduction: 0 },
    { upTo: 360_000, rate: 11.2, deduction: 9_360 },
    { upTo: 720_000, rate: 13.5, deduction: 17_640 },
    { upTo: 1_800_000, rate: 16, deduction: 35_640 },
    { upTo: 3_600_000, rate: 21, deduction: 125_640 },
  ],
  V: [
    { upTo: 180_000, rate: 15.5, deduction: 0 },
    { upTo: 360_000, rate: 18, deduction: 4_500 },
    { upTo: 720_000, rate: 19.5, deduction: 9_900 },
    { upTo: 1_800_000, rate: 20.5, deduction: 17_100 },
    { upTo: 3_600_000, rate: 23, deduction: 62_100 },
  ],
};

export const SIMPLES_ESTIMATE_LIMIT = 3_600_000;

/**
 * Effective Simples Nacional rate, in percent, for a service company with this yearly revenue:
 * (revenue × nominal rate − deduction) ÷ revenue (LC 123/2006, art. 18 §1º-A). Null when there is
 * no revenue or it is above what the estimate covers.
 */
export function simplesEffectiveRate(annualRevenue: number, annex: SimplesAnnex): number | null {
  if (!(annualRevenue > 0) || annualRevenue > SIMPLES_ESTIMATE_LIMIT) return null;
  const { rate, deduction } = brackets[annex].find((bracket) => annualRevenue <= bracket.upTo)!;
  return round2((((annualRevenue * rate) / 100 - deduction) / annualRevenue) * 100);
}

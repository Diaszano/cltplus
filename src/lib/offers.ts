import { round2 } from './money';
import { calcNetSalary } from './net-salary';
import { canEstimate, type TaxPeriod } from './tables';

export type Offer = { salary: number; benefits: number; deductions: number; dependents: number };

export function compareOffers(a: Offer, b: Offer, period: TaxPeriod) {
  function calculate(offer: Offer) {
    return calcNetSalary({
      baseSalary: offer.salary,
      dependents: offer.dependents,
      earnings: [],
      deductions: [{ name: 'Outros descontos', mode: 'value', amount: offer.deductions }],
      year: Number(period.paidOn.slice(0, 4)),
      period,
    });
  }

  const first = calculate(a);
  const second = calculate(b);
  if ((first.fallback || second.fallback) && !canEstimate(period)) return null;

  function row(label: string, left: number, right: number) {
    return { label, a: left, b: right, difference: round2(right - left) };
  }

  return [
    row('Líquido mensal', first.net, second.net),
    row('Benefícios mensais', a.benefits, b.benefits),
    row('Líquido + benefícios', round2(first.net + a.benefits), round2(second.net + b.benefits)),
  ];
}

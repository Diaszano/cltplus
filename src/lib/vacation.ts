import { round2 } from './money';
import { tablesFor } from './tables';
import { calcInss } from './inss';
import { calcIrrf } from './irrf';

export function calcVacation(i: { salary: number; days: number; soldDays: number; averageExtras: number; dependents: number; year: number }) {
  const { tables, fallback } = tablesFor(i.year);
  const errors: Partial<Record<'days' | 'soldDays', string>> = {};
  if (i.days < 5 || i.days > 30) errors.days = 'As férias precisam ter de 5 a 30 dias.';
  else if (i.soldDays > 10) errors.soldDays = 'Você pode vender no máximo 10 dias (1/3 de 30). Ajuste para 10 ou menos.';
  else if (i.days + i.soldDays > 30) errors.soldDays = 'Férias e dias vendidos somam mais de 30 dias.';

  const zero = { vacationPay: 0, third: 0, gross: 0, inss: 0, irrf: 0, net: 0, allowance: 0, allowanceThird: 0, totalNet: 0 };
  if (Object.keys(errors).length) return { ...zero, tableYear: tables.year, fallback, errors };

  const daily = (i.salary + i.averageExtras) / 30;
  const vacationPay = round2(daily * i.days);
  const third = round2((daily * i.days) / 3);
  const gross = round2(vacationPay + third);
  const inss = calcInss(gross, tables);
  const { tax: irrf } = calcIrrf({ taxableIncome: gross, inss, dependents: i.dependents, alimony: 0 }, tables);
  const net = round2(gross - inss - irrf);
  const allowance = round2(daily * i.soldDays);
  const allowanceThird = round2((daily * i.soldDays) / 3);
  const totalNet = round2(net + allowance + allowanceThird);
  return { vacationPay, third, gross, inss, irrf, net, allowance, allowanceThird, totalNet, tableYear: tables.year, fallback, errors };
}

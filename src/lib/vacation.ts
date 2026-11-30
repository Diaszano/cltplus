import { round2 } from './money';
import { tablesForPeriod, type TaxPeriod } from './tables';
import { calcInss } from './inss';
import { calcIrrf } from './irrf';

export function calcVacation(i: {
  salary: number;
  days: number;
  soldDays: number;
  averageExtras: number;
  dependents: number;
  year: number;
  period?: TaxPeriod;
  alimony?: number;
  advanceThirteenth?: boolean;
}) {
  const { tables, fallback } = tablesForPeriod(i.year, i.period);
  const errors: Partial<Record<'days' | 'soldDays', string>> = {};
  if (i.days < 5 || i.days > 30) errors.days = 'As férias precisam ter de 5 a 30 dias.';
  else if (i.soldDays > 10)
    errors.soldDays = 'Você pode vender no máximo 10 dias (1/3 de 30). Ajuste para 10 ou menos.';
  else if (i.days + i.soldDays > 30)
    errors.soldDays = 'Férias e dias vendidos somam mais de 30 dias.';

  const zero = {
    vacationPay: 0,
    third: 0,
    gross: 0,
    inss: 0,
    irrfBase: 0,
    irrf: 0,
    irrfMethod: 'legal' as const,
    irrfReduction: 0,
    alimony: 0,
    net: 0,
    allowance: 0,
    allowanceThird: 0,
    thirteenthAdvance: 0,
    totalNet: 0,
  };
  if (Object.keys(errors).length) return { ...zero, tableYear: tables.year, fallback, errors };

  const daily = (i.salary + i.averageExtras) / 30;
  const vacationPay = round2(daily * i.days);
  const third = round2((daily * i.days) / 3);
  const gross = round2(vacationPay + third);
  const inss = calcInss(gross, tables);
  const allowance = round2(daily * i.soldDays);
  // SC Cosit nº 209/2021: the 1/3 on sold vacation days is INSS-exempt but counts toward the IRRF base
  const allowanceThird = round2((daily * i.soldDays) / 3);
  const alimony = round2(i.alimony ?? 0);
  const thirteenthAdvance = i.advanceThirteenth ? round2((i.salary + i.averageExtras) / 2) : 0;
  const irrfBase = round2(gross + allowanceThird);
  const {
    tax: irrf,
    method: irrfMethod,
    reduction: irrfReduction,
  } = calcIrrf({ taxableIncome: irrfBase, inss, dependents: i.dependents, alimony }, tables);
  const net = round2(gross - inss - irrf - alimony);
  const totalNet = round2(
    gross + allowance + allowanceThird + thirteenthAdvance - inss - irrf - alimony,
  );
  return {
    vacationPay,
    third,
    gross,
    inss,
    irrfBase,
    irrf,
    irrfMethod,
    irrfReduction,
    alimony,
    net,
    allowance,
    allowanceThird,
    thirteenthAdvance,
    totalNet,
    tableYear: tables.year,
    fallback,
    errors,
  };
}

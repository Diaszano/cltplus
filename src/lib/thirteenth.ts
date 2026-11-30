import { calcInss } from './inss';
import { calcIrrf } from './irrf';
import { round2 } from './money';
import { tablesForPeriod, type TaxPeriod } from './tables';

export function calcThirteenth(i: {
  salary: number;
  monthsWorked: number;
  averageExtras: number;
  dependents: number;
  alimony?: number;
  year: number;
  period?: TaxPeriod;
}) {
  const { tables, fallback } = tablesForPeriod(i.year, i.period);
  const errors: Partial<Record<'monthsWorked', string>> = {};
  if (!Number.isInteger(i.monthsWorked) || i.monthsWorked < 1 || i.monthsWorked > 12) {
    errors.monthsWorked = 'Informe de 1 a 12 meses trabalhados no ano.';
  }

  const zero = {
    base: 0,
    gross: 0,
    firstInstallment: 0,
    secondInstallment: 0,
    inss: 0,
    irrf: 0,
    irrfMethod: 'legal' as const,
    irrfReduction: 0,
    alimony: 0,
    totalNet: 0,
  };
  if (Object.keys(errors).length) {
    return { ...zero, tableYear: tables.year, fallback, errors };
  }

  const base = round2(i.salary + i.averageExtras);
  const gross = round2((base * i.monthsWorked) / 12);
  // Lei 4.749/65: 1st installment = 50% with no INSS or IRRF deductions
  const firstInstallment = round2(gross / 2);
  // Exclusive withholding tax on the full gross 13th salary
  const inss = calcInss(gross, tables);
  const alimony = round2(i.alimony ?? 0);
  const {
    tax: irrf,
    method: irrfMethod,
    reduction: irrfReduction,
  } = calcIrrf({ taxableIncome: gross, inss, dependents: i.dependents, alimony }, tables);
  const secondInstallment = round2(gross - firstInstallment - inss - irrf - alimony);
  const totalNet = round2(gross - inss - irrf - alimony);

  return {
    base,
    gross,
    firstInstallment,
    secondInstallment,
    inss,
    irrf,
    irrfMethod,
    irrfReduction,
    alimony,
    totalNet,
    tableYear: tables.year,
    fallback,
    errors,
  };
}

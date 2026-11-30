import { calcInss } from './inss';
import { calcIrrf } from './irrf';
import { round2 } from './money';
import { MONTHLY_HOURS, NIGHT_HOUR_FACTOR, NIGHT_RATE } from './net-salary';
import { tablesForPeriod, type TaxPeriod } from './tables';

export function calcOvertime(i: {
  salary: number;
  monthlyHours?: number;
  hours50: number;
  hours100: number;
  hoursNight: number;
  includeDsr: boolean;
  businessDays?: number;
  restDays?: number;
  dependents: number;
  year: number;
  period?: TaxPeriod;
}) {
  const { tables, fallback } = tablesForPeriod(i.year, i.period);
  const monthlyHours = i.monthlyHours ?? MONTHLY_HOURS;
  const businessDays = i.businessDays ?? 25;
  const restDays = i.restDays ?? 5;

  const rawHourly = i.salary / monthlyHours;
  const hourlyRate = round2(rawHourly);
  const rate50 = round2(rawHourly * 1.5);
  const rate100 = round2(rawHourly * 2);
  // OJ 97 SDI-1 TST: night premium (20%) is part of the night overtime base + reduced hour (52m30s)
  const rateNight = round2(rawHourly * (1 + NIGHT_RATE) * 1.5);
  const reducedNightHours = round2(i.hoursNight * NIGHT_HOUR_FACTOR);

  const overtime50 = round2(rawHourly * 1.5 * i.hours50);
  const overtime100 = round2(rawHourly * 2 * i.hours100);
  const overtimeNight = round2(
    rawHourly * (1 + NIGHT_RATE) * 1.5 * (i.hoursNight * NIGHT_HOUR_FACTOR),
  );
  const overtimeTotal = round2(overtime50 + overtime100 + overtimeNight);

  // Lei 605/49 & Súmula 172 TST: overtime reflected in the paid weekly rest (DSR)
  const dsr =
    i.includeDsr && businessDays > 0 && overtimeTotal > 0
      ? round2((overtimeTotal / businessDays) * restDays)
      : 0;
  const gross = round2(overtimeTotal + dsr);

  // Marginal impact on the monthly payroll (extra INSS and IRRF caused by overtime)
  const baseInss = calcInss(i.salary, tables);
  const baseIrrf = calcIrrf(
    { taxableIncome: i.salary, inss: baseInss, dependents: i.dependents, alimony: 0 },
    tables,
  ).tax;
  const totalGross = round2(i.salary + gross);
  const totalInss = calcInss(totalGross, tables);
  const totalIrrf = calcIrrf(
    { taxableIncome: totalGross, inss: totalInss, dependents: i.dependents, alimony: 0 },
    tables,
  ).tax;

  const inss = round2(totalInss - baseInss);
  const irrf = round2(totalIrrf - baseIrrf);
  const net = round2(gross - inss - irrf);
  const fgts = round2(gross * 0.08);

  return {
    hourlyRate,
    rate50,
    rate100,
    rateNight,
    reducedNightHours,
    overtime50,
    overtime100,
    overtimeNight,
    overtimeTotal,
    dsr,
    gross,
    inss,
    irrf,
    net,
    fgts,
    tableYear: tables.year,
    fallback,
  };
}

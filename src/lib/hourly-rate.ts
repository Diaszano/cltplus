import type { TaxPeriod } from './tables';
import { round2 } from './money';
import { calcNetSalary, NIGHT_HOUR_FACTOR, NIGHT_RATE } from './net-salary';

export type HourlyRateInput = {
  salary: number;
  monthlyHours: number;
  hoursPerDay: number;
  dependents: number;
  extras?: number;
  simulatedHours?: number;
  year: number;
  period?: TaxPeriod;
};

export type HourlyRateResult = {
  grossHour: number;
  netHour: number;
  netWithExtrasHour?: number;
  grossDay: number;
  netDay: number;
  grossMinute: number;
  overtime50: number;
  overtime100: number;
  nightHour: number;
  simulatedGross: number;
  simulatedNet: number;
  tableYear: number;
  fallback: boolean;
};

/** Calculates gross, net, daily, minute, overtime, and night hourly values from monthly salary and work schedule. */
export function calcHourlyRate(i: HourlyRateInput): HourlyRateResult {
  const netRes = calcNetSalary({
    baseSalary: i.salary,
    earnings: [],
    deductions: [],
    dependents: i.dependents,
    year: i.year,
    period: i.period,
    monthlyHours: i.monthlyHours,
  });

  const rawGrossHour = i.salary / i.monthlyHours;
  const rawNetHour = netRes.net / i.monthlyHours;
  const extras = i.extras ?? 0;
  const sim = i.simulatedHours ?? 0;

  return {
    grossHour: round2(rawGrossHour),
    netHour: round2(rawNetHour),
    netWithExtrasHour: extras > 0 ? round2((netRes.net + extras) / i.monthlyHours) : undefined,
    grossDay: round2(rawGrossHour * i.hoursPerDay),
    netDay: round2(rawNetHour * i.hoursPerDay),
    grossMinute: round2(rawGrossHour / 60),
    overtime50: round2(rawGrossHour * 1.5),
    overtime100: round2(rawGrossHour * 2),
    nightHour: round2(rawGrossHour * (1 + NIGHT_RATE) * NIGHT_HOUR_FACTOR),
    simulatedGross: sim > 0 ? round2(rawGrossHour * sim) : 0,
    simulatedNet: sim > 0 ? round2(rawNetHour * sim) : 0,
    tableYear: netRes.tableYear,
    fallback: netRes.fallback,
  };
}

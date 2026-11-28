import { round2 } from './money';
import { tablesForPeriod, type TaxPeriod } from './tables';
import { traceInss } from './inss';
import { calcIrrf } from './irrf';

export const MONTHLY_HOURS = 220;
export const NIGHT_HOUR_FACTOR = 60 / 52.5;
export const NIGHT_RATE = 0.2;

export type ItemMode = 'value' | 'percent' | 'hours' | 'days';
export type EarningKind = 'other' | 'overtime' | 'night' | 'bonus' | 'exempt';
export type DeductionKind = 'transport' | 'meal' | 'alimony' | 'absence' | 'other';
export const PAT_MAX_PERCENT = 20;

export type Item = {
  name: string;
  mode: ItemMode;
  amount: number;
  benefitCost?: number;
  kind?: EarningKind | DeductionKind;
  overtimeRate?: 50 | 100;
  bonusType?: 'salarial' | 'premio';
};

export type EarningResult = {
  name: string;
  value: number;
  exempt: boolean;
  inss: boolean;
  detail?: string;
};

const VT_ERROR = 'O máximo que a empresa pode descontar é 6%.';

function formatHours(h: number): string {
  return Number.isInteger(h) ? String(h) : Number(h.toFixed(2)).toString().replace('.', ',');
}

function evalEarning(e: Item, baseSalary: number, monthlyHours: number): EarningResult {
  const exempt = e.kind === 'exempt';
  const isPremio = e.kind === 'bonus' && e.bonusType === 'premio';
  const inss = !exempt && !isPremio;

  let value: number;
  let detail: string | undefined;

  if (e.mode === 'percent') {
    value = round2((baseSalary * e.amount) / 100);
  } else if (e.mode === 'hours') {
    if (e.kind === 'overtime') {
      const rate = e.overtimeRate ?? 50;
      value = round2((baseSalary / monthlyHours) * (1 + rate / 100) * e.amount);
      if (e.amount > 0) detail = `${formatHours(e.amount)}h a ${rate}% (base ${monthlyHours}h)`;
    } else if (e.kind === 'night') {
      const reduced = e.amount * NIGHT_HOUR_FACTOR;
      value = round2((baseSalary / monthlyHours) * NIGHT_RATE * reduced);
      if (e.amount > 0)
        detail = `${formatHours(e.amount)}h (${formatHours(round2(reduced))}h reduzidas, 20%)`;
    } else {
      value = round2((baseSalary / monthlyHours) * e.amount);
    }
  } else {
    value = round2(e.amount);
  }

  if (exempt) detail = 'Isento de INSS e IR';
  else if (isPremio) detail = 'Prêmio (isento de INSS, incide IR)';

  return { name: e.name, value, exempt, inss, detail };
}

export function calcNetSalary(i: {
  baseSalary: number;
  earnings: Item[];
  deductions: Item[];
  dependents: number;
  year: number;
  period?: TaxPeriod;
  monthlyHours?: number;
}) {
  const monthlyHours = i.monthlyHours ?? MONTHLY_HOURS;
  const { tables, fallback } = tablesForPeriod(i.year, i.period);
  const val = (it: Item, base: number) => {
    if (it.mode === 'percent') return round2((base * it.amount) / 100);
    if (it.mode === 'days') return round2((i.baseSalary / 30) * it.amount);
    if (it.mode === 'hours') return round2((i.baseSalary / monthlyHours) * it.amount);
    return round2(it.amount);
  };
  const errors: Record<string, string> = {};

  const earnings = i.earnings.map((e) => evalEarning(e, i.baseSalary, monthlyHours));
  const taxableEarnings = earnings.filter((e) => !e.exempt).reduce((s, e) => s + e.value, 0);
  const exemptTotal = round2(earnings.filter((e) => e.exempt).reduce((s, e) => s + e.value, 0));
  const gross = round2(i.baseSalary + taxableEarnings);

  // VT % is over the base salary (Lei 7.418); every other % deduction is over the gross
  const deductions = i.deductions.map((d, idx) => {
    if (d.kind === 'meal' && d.mode === 'percent') {
      const cost = d.benefitCost;
      if (cost === undefined || !Number.isFinite(cost) || cost < 0) {
        errors[String(idx)] = 'Informe o custo direto do benefício.';
        return { name: d.name, value: 0 };
      }
      if (d.amount > PAT_MAX_PERCENT) {
        errors[String(idx)] = 'No PAT, a participação máxima é de 20%.';
      }
      return { name: d.name, value: round2((cost * Math.min(d.amount, PAT_MAX_PERCENT)) / 100) };
    }
    let value = val(d, d.kind === 'transport' ? i.baseSalary : gross);
    if (d.kind === 'transport') {
      const cap = round2(i.baseSalary * 0.06);
      if (value > cap) {
        value = cap;
        errors[String(idx)] = VT_ERROR;
      }
    }
    return { name: d.name, value };
  });

  const absences = deductions.reduce(
    (s, d, idx) => (i.deductions[idx].kind === 'absence' ? s + d.value : s),
    0,
  );
  const inssEarnings = earnings.filter((e) => e.inss).reduce((s, e) => s + e.value, 0);
  const inssBase = Math.max(0, round2(i.baseSalary + inssEarnings - absences));
  const irrfBase = Math.max(0, round2(gross - absences));

  const inssTrace = traceInss(inssBase, tables);
  const inss = inssTrace.total;
  const alimony = deductions.reduce(
    (s, d, idx) => (i.deductions[idx].kind === 'alimony' ? s + d.value : s),
    0,
  );
  const irrfTrace = calcIrrf(
    { taxableIncome: irrfBase, inss, dependents: i.dependents, alimony },
    tables,
  );
  const irrf = irrfTrace.tax;
  const net = round2(
    gross + exemptTotal - inss - irrf - deductions.reduce((s, d) => s + d.value, 0),
  );

  return {
    gross,
    inssBase,
    irrfBase,
    exemptTotal,
    earnings,
    inss,
    irrf,
    inssTrace,
    irrfTrace,
    deductions,
    net,
    tableYear: tables.year,
    fallback,
    errors,
  };
}

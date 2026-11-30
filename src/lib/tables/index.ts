import { daysInMonth, MONTHS } from '../calendar/dates';
import { tables2026 } from './2026';
import generated from './generated.json';

export type TaxTables = {
  year: number;
  inss: { upTo: number; rate: number }[];
  irrf: { upTo: number | null; rate: number; deduction: number }[];
  dependentDeduction: number;
  simplifiedDiscount: number;
  reduction: {
    fullUpTo: number;
    fullCap?: number;
    partialUpTo: number;
    a: number;
    b: number;
  } | null;
};

const all: TaxTables[] = [tables2026].sort((a, b) => a.year - b.year);

export function tablesFor(year: number): { tables: TaxTables; fallback: boolean } {
  const tables = all.filter((t) => t.year <= year).at(-1) ?? all[0];
  return { tables, fallback: tables.year !== year };
}

type Validity = { from: string; through?: string; source: string };
type InssRule = Validity & { brackets: TaxTables['inss'] };
type IrrfRule = Validity &
  Pick<TaxTables, 'dependentDeduction' | 'simplifiedDiscount' | 'reduction'> & {
    brackets: TaxTables['irrf'];
  };

export type TaxPeriod = { competence: string; paidOn: string };

export function ruleAt<T extends Validity>(rules: T[], date: string): T | null {
  return (
    rules
      .filter((rule) => rule.from <= date && (!rule.through || date <= rule.through))
      .sort((a, b) => b.from.localeCompare(a.from))[0] ?? null
  );
}

export function rulesFor(competence: string, paidOn: string) {
  const payment = new Date(`${paidOn}T00:00:00Z`);
  const validPayment =
    /^\d{4}-\d{2}-\d{2}$/.test(paidOn) &&
    Number.isFinite(payment.getTime()) &&
    payment.toISOString().slice(0, 10) === paidOn;
  return {
    inss: /^\d{4}-(0[1-9]|1[0-2])$/.test(competence)
      ? ruleAt<InssRule>(generated.inss, `${competence}-01`)
      : null,
    irrf: validPayment ? ruleAt<IrrfRule>(generated.irrf, paidOn) : null,
  };
}

/** Year of the newest official IRRF rule already in effect on `date` (YYYY-MM-DD). */
export function tablesYearOn(date: string): number {
  const starts = generated.irrf.map((rule) => rule.from).sort();
  const current = starts.filter((from) => from <= date).at(-1) ?? starts[0];
  return Number(current.slice(0, 4));
}

/** The month used by sample calculations: `today`'s month, or December of the newest table year. */
export function samplePeriod(today: string): TaxPeriod & { year: number; label: string } {
  const year = tablesYearOn(today);
  const month = year === Number(today.slice(0, 4)) ? Number(today.slice(5, 7)) : 12;
  const mm = String(month).padStart(2, '0');
  return {
    year,
    competence: `${year}-${mm}`,
    paidOn: `${year}-${mm}-${daysInMonth(year, month)}`,
    label: `${MONTHS[month - 1]} de ${year}`,
  };
}

export function tablesForPeriod(year: number, period?: TaxPeriod) {
  const legacy = tablesFor(year);
  if (!period) return { ...legacy, rules: null };
  const rules = rulesFor(period.competence, period.paidOn);
  if (!rules.inss || !rules.irrf) return { ...legacy, fallback: true, rules };
  return {
    tables: {
      year: Number(rules.irrf.from.slice(0, 4)),
      inss: rules.inss.brackets,
      irrf: rules.irrf.brackets,
      dependentDeduction: rules.irrf.dependentDeduction,
      simplifiedDiscount: rules.irrf.simplifiedDiscount,
      reduction: rules.irrf.reduction,
    },
    fallback: false,
    rules,
  };
}

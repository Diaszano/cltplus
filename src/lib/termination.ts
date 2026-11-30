import { addDays, daysInMonth, diffDays } from './calendar/dates';
import { calcInss } from './inss';
import { calcIrrf } from './irrf';
import { round2 } from './money';
import { tablesForPeriod } from './tables';

export type TerminationReason = 'sem-justa-causa' | 'pedido-demissao' | 'justa-causa' | 'acordo';
export type NoticeType = 'trabalhado' | 'indenizado' | 'dispensado';

const pad = (n: number) => String(n).padStart(2, '0');
const parseYMD = (iso: string) => iso.split('-').map(Number) as [number, number, number];
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** One avo per calendar month with at least 15 days in the contract, including projected notice. */
function countThirteenthMonths(year: number, admission: string, end: string): number {
  let count = 0;
  for (let month = 1; month <= 12; month++) {
    const first = toISO(year, month, 1);
    const last = toISO(year, month, daysInMonth(year, month));
    const from = admission > first ? admission : first;
    const to = end < last ? end : last;
    if (diffDays(from, to) + 1 >= 15) count++;
  }
  return count;
}

/** Counts proportional vacation avos from the start of the current aquisitive period to endISO (Art. 146 CLT). */
function countProportionalVacationMonths(
  admissionISO: string,
  completeYears: number,
  endISO: string,
): number {
  const [admY, admM, admD] = parseYMD(admissionISO);
  const startY = admY + completeYears;
  const periodStart = toISO(startY, admM, Math.min(admD, daysInMonth(startY, admM)));
  if (diffDays(periodStart, endISO) < 0) return 0;

  let months = 0;
  let cursor = periodStart;
  while (months < 12) {
    const nextMonthIdx = months + 1;
    const totalMonths = admM - 1 + nextMonthIdx;
    const ny = startY + Math.floor(totalMonths / 12);
    const nm = (totalMonths % 12) + 1;
    const nextBoundary = toISO(ny, nm, Math.min(admD, daysInMonth(ny, nm)));
    // Full aquisitive month completes on the day before next anniversary; e.g. 01/03 to 31/03
    const monthEnd = addDays(nextBoundary, -1);
    if (diffDays(monthEnd, endISO) >= 0) {
      months++;
      cursor = nextBoundary;
    } else {
      break;
    }
  }

  if (months < 12 && diffDays(cursor, endISO) + 1 >= 15) {
    months++;
  }
  return Math.min(12, months);
}

export function calcTermination(i: {
  salary: number;
  admissionDate: string;
  terminationDate: string;
  paidOn?: string;
  reason: TerminationReason;
  noticeType: NoticeType;
  hasAccruedVacation: boolean;
  thirteenthAdvancePaid?: number;
  fgtsBalance?: number;
  dependents: number;
  alimony?: number;
}) {
  const [admY, admM, admD] = parseYMD(i.admissionDate);
  const [termY, termM, termD] = parseYMD(i.terminationDate);
  const { tables, fallback } = tablesForPeriod(termY, {
    competence: i.terminationDate.slice(0, 7),
    paidOn: i.paidOn ?? i.terminationDate,
  });

  const completeYears = Math.max(
    0,
    termY - admY - (termM < admM || (termM === admM && termD < admD) ? 1 : 0),
  );

  // Lei 12.506/2011: 30 days + 3 days per full year, up to 90 days
  const noticeDays = Math.min(90, 30 + completeYears * 3);
  let noticePay = 0;
  let noticeDeduction = 0;
  let projectedEnd = i.terminationDate;

  if (i.reason === 'sem-justa-causa' && i.noticeType === 'indenizado') {
    noticePay = round2((i.salary / 30) * noticeDays);
    projectedEnd = addDays(i.terminationDate, noticeDays);
  } else if (i.reason === 'acordo' && i.noticeType === 'indenizado') {
    noticePay = round2(((i.salary / 30) * noticeDays) / 2);
    projectedEnd = addDays(i.terminationDate, noticeDays);
  } else if (i.reason === 'pedido-demissao' && i.noticeType === 'indenizado') {
    // An employee who does not work the notice period has at most 30 days deducted (Art. 487 §2º CLT)
    noticeDeduction = round2(i.salary);
  }

  const dim = daysInMonth(termY, termM);
  const daysWorked = admY === termY && admM === termM ? Math.max(0, termD - admD + 1) : termD;
  const salaryBalance = round2((i.salary / dim) * daysWorked);

  // Proportional 13th salary: due in every termination type except dismissal for cause
  const thirteenthByYear = [];
  if (i.reason !== 'justa-causa') {
    const [endYear] = parseYMD(projectedEnd);
    for (let year = termY; year <= endYear; year++) {
      const months = countThirteenthMonths(year, i.admissionDate, projectedEnd);
      if (months === 0) continue;
      const gross = round2((i.salary * months) / 12);
      const advance = year === termY ? round2(Math.min(i.thirteenthAdvancePaid ?? 0, gross)) : 0;
      const inss = calcInss(gross, tables);
      const irrf = calcIrrf(
        { taxableIncome: gross, inss, dependents: i.dependents, alimony: 0 },
        tables,
      ).tax;
      thirteenthByYear.push({ year, months, gross, advance, inss, irrf });
    }
  }
  const thirteenthMonths = thirteenthByYear.reduce((sum, row) => sum + row.months, 0);
  const thirteenthProp = round2(thirteenthByYear.reduce((sum, row) => sum + row.gross, 0));
  const thirteenthAdvance = round2(thirteenthByYear.reduce((sum, row) => sum + row.advance, 0));
  const inssThirteenth = round2(thirteenthByYear.reduce((sum, row) => sum + row.inss, 0));
  const irrfThirteenth = round2(thirteenthByYear.reduce((sum, row) => sum + row.irrf, 0));

  // Overdue vacation + 1/3: due even on dismissal for cause (Art. 146 CLT)
  const accruedVacation = i.hasAccruedVacation ? round2(i.salary) : 0;
  const accruedVacationThird = i.hasAccruedVacation ? round2(i.salary / 3) : 0;

  // Proportional vacation + 1/3: due except on dismissal for cause (Súmula 261 TST covers resignation)
  let propVacationMonths = 0;
  let propVacation = 0;
  let propVacationThird = 0;
  if (i.reason !== 'justa-causa') {
    propVacationMonths = countProportionalVacationMonths(
      i.admissionDate,
      completeYears,
      projectedEnd,
    );
    propVacation = round2((i.salary * propVacationMonths) / 12);
    propVacationThird = round2(propVacation / 3);
  }

  // Separate taxation and legal exemptions (paid-out notice and indemnified vacation are exempt from INSS and IRRF)
  const inssSalary = calcInss(salaryBalance, tables);
  const alimony = round2(i.alimony ?? 0);
  const irrfSalary = calcIrrf(
    { taxableIncome: salaryBalance, inss: inssSalary, dependents: i.dependents, alimony },
    tables,
  ).tax;
  const totalEarnings = round2(
    salaryBalance +
      noticePay +
      thirteenthProp +
      accruedVacation +
      accruedVacationThird +
      propVacation +
      propVacationThird,
  );
  const totalDeductions = round2(
    inssSalary +
      inssThirteenth +
      irrfSalary +
      irrfThirteenth +
      noticeDeduction +
      thirteenthAdvance +
      alimony,
  );
  const netTotal = round2(totalEarnings - totalDeductions);

  // FGTS (linked account, outside the TRCT)
  const fgtsMonth = round2((salaryBalance + thirteenthProp + noticePay) * 0.08);
  const fgtsBase = round2((i.fgtsBalance ?? 0) + fgtsMonth);
  const fgtsFineRate = i.reason === 'sem-justa-causa' ? 0.4 : i.reason === 'acordo' ? 0.2 : 0;
  const fgtsFine = round2(fgtsBase * fgtsFineRate);
  const fgtsWithdrawable =
    i.reason === 'sem-justa-causa'
      ? round2(fgtsBase + fgtsFine)
      : i.reason === 'acordo'
        ? round2((fgtsBase + fgtsFine) * 0.8)
        : 0;
  const unemploymentInsurance =
    i.reason === 'sem-justa-causa' ? 'Pode ter direito' : 'Sem direito por este motivo de rescisão';

  return {
    daysWorked,
    daysInMonth: dim,
    completeYears,
    noticeDays,
    projectedEnd,
    salaryBalance,
    noticePay,
    noticeDeduction,
    thirteenthByYear,
    thirteenthMonths,
    thirteenthProp,
    thirteenthAdvance,
    accruedVacation,
    accruedVacationThird,
    propVacationMonths,
    propVacation,
    propVacationThird,
    inssSalary,
    inssThirteenth,
    irrfSalary,
    irrfThirteenth,
    alimony,
    totalEarnings,
    totalDeductions,
    netTotal,
    fgtsMonth,
    fgtsBase,
    fgtsFineRate,
    fgtsFine,
    fgtsWithdrawable,
    unemploymentInsurance,
    tableYear: tables.year,
    fallback,
  };
}

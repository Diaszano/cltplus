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

/** Counts calendar months in [startISO, endISO] where worked days >= 15 (Lei 4.090/62). */
function countThirteenthMonths(startISO: string, endISO: string): number {
  if (diffDays(startISO, endISO) < 0) return 0;
  const [sy, sm] = parseYMD(startISO);
  const [ey, em] = parseYMD(endISO);
  let count = 0;
  for (let y = sy, m = sm; y * 12 + m <= ey * 12 + em; m === 12 ? (y++, (m = 1)) : m++) {
    const dim = daysInMonth(y, m);
    const first = toISO(y, m, 1);
    const last = toISO(y, m, dim);
    const from = diffDays(first, startISO) > 0 ? startISO : first;
    const to = diffDays(last, endISO) < 0 ? endISO : last;
    if (diffDays(from, to) + 1 >= 15) count++;
  }
  return Math.min(12, count);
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

  // Lei 12.506/2011: 30 dias + 3 dias por ano completo, máximo 90 dias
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
    // Empregado que não cumpre aviso prévio sofre desconto de no máximo 30 dias (Art. 487 §2º CLT)
    noticeDeduction = round2(i.salary);
  }

  const dim = daysInMonth(termY, termM);
  const daysWorked = admY === termY && admM === termM ? Math.max(0, termD - admD + 1) : termD;
  const salaryBalance = round2((i.salary / dim) * daysWorked);

  // 13º proporcional: devido em todas as modalidades exceto justa causa
  let thirteenthMonths = 0;
  let thirteenthProp = 0;
  if (i.reason !== 'justa-causa') {
    const yearStart = toISO(termY, 1, 1);
    const thirteenthStart = diffDays(yearStart, i.admissionDate) > 0 ? i.admissionDate : yearStart;
    thirteenthMonths = countThirteenthMonths(thirteenthStart, projectedEnd);
    thirteenthProp = round2((i.salary * thirteenthMonths) / 12);
  }
  const thirteenthAdvance =
    thirteenthProp > 0 ? round2(Math.min(i.thirteenthAdvancePaid ?? 0, thirteenthProp)) : 0;

  // Férias vencidas + 1/3: devidas mesmo na justa causa (Art. 146 CLT)
  const accruedVacation = i.hasAccruedVacation ? round2(i.salary) : 0;
  const accruedVacationThird = i.hasAccruedVacation ? round2(i.salary / 3) : 0;

  // Férias proporcionais + 1/3: devidas exceto na justa causa (Súmula 261 TST garante no pedido)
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

  // Tributação separada e isenções legais (aviso prévio indenizado e férias indenizadas são isentos de INSS e IRRF)
  const inssSalary = calcInss(salaryBalance, tables);
  const inssThirteenth = thirteenthProp > 0 ? calcInss(thirteenthProp, tables) : 0;
  const alimony = round2(i.alimony ?? 0);
  const irrfSalary = calcIrrf(
    { taxableIncome: salaryBalance, inss: inssSalary, dependents: i.dependents, alimony },
    tables,
  ).tax;
  const irrfThirteenth =
    thirteenthProp > 0
      ? calcIrrf(
          {
            taxableIncome: thirteenthProp,
            inss: inssThirteenth,
            dependents: i.dependents,
            alimony: 0,
          },
          tables,
        ).tax
      : 0;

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

  // FGTS (conta vinculada, fora do TRCT)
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
  const hasUnemploymentInsurance = i.reason === 'sem-justa-causa';

  return {
    daysWorked,
    daysInMonth: dim,
    completeYears,
    noticeDays,
    projectedEnd,
    salaryBalance,
    noticePay,
    noticeDeduction,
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
    hasUnemploymentInsurance,
    tableYear: tables.year,
    fallback,
  };
}

import { addDays, daysInMonth, diffDays, MONTHS, weekday } from './calendar/dates';
import { holidaysBH } from './calendar/holidays';
import { calcInss } from './inss';
import { calcIrrf } from './irrf';
import { round2 } from './money';
import { tablesFor } from './tables';
import { calcVacation } from './vacation';

const holiday = (iso: string) => holidaysBH(+iso.slice(0, 4), { carnival: false }).has(iso);
const pad = (n: number) => String(n).padStart(2, '0');

export type TimelineEvent = { date: string; title: string; amount: number; detail: string };

export function calcVacationMonth(i: {
  salary: number;
  start: string;
  days: number;
  soldDays: number;
  dependents: number;
  averageExtras?: number;
  alimony?: number;
  advanceThirteenth?: boolean;
  otherDeductions?: number;
  payday: number;
  paydayType?: 'business' | 'calendar';
  advance?: { amount: number; day: number };
}): { events: TimelineEvent[]; tableYear: number; fallback: boolean } {
  const events: TimelineEvent[] = [];

  let pay = addDays(i.start, -2);
  while (weekday(pay) === 0 || weekday(pay) === 6 || holiday(pay)) pay = addDays(pay, -1);
  const payYear = +pay.slice(0, 4);
  const v = calcVacation({
    salary: i.salary,
    days: i.days,
    soldDays: i.soldDays,
    averageExtras: i.averageExtras ?? 0,
    dependents: i.dependents,
    alimony: i.alimony ?? 0,
    advanceThirteenth: i.advanceThirteenth ?? false,
    year: payYear,
  });

  const end = addDays(i.start, i.days - 1);
  const nthBusinessDay = (y: number, m: number, n: number) => {
    let d = `${y}-${pad(m)}-01`;
    for (let c = 0; ; d = addDays(d, 1)) {
      if (weekday(d) !== 0 && !holiday(d) && ++c === n) return d;
    }
  };
  const paydayDate = (y: number, m: number) =>
    i.paydayType === 'calendar'
      ? `${y}-${pad(m)}-${pad(Math.min(i.payday, daysInMonth(y, m)))}`
      : nthBusinessDay(y, m, i.payday);

  // Build competence slices for every calendar month touched by [start, end]
  const rawSlices: { y: number; m: number; dim: number; vacDays: number; worked: number }[] = [];
  let y = +i.start.slice(0, 4),
    m = +i.start.slice(5, 7);
  const endKey = +end.slice(0, 4) * 12 + +end.slice(5, 7);
  for (; y * 12 + m <= endKey; m === 12 ? (y++, (m = 1)) : m++) {
    const dim = daysInMonth(y, m);
    const first = `${y}-${pad(m)}-01`;
    const last = `${y}-${pad(m)}-${pad(dim)}`;
    const from = diffDays(first, i.start) > 0 ? i.start : first;
    const to = diffDays(last, end) < 0 ? end : last;
    const vacDays = diffDays(from, to) + 1;
    rawSlices.push({ y, m, dim, vacDays, worked: Math.max(0, dim - vacDays) });
  }

  let sumPrevVacGross = 0;
  const slices = rawSlices.map((s, idx) => {
    const vacGross =
      idx === rawSlices.length - 1
        ? round2(v.gross - sumPrevVacGross)
        : round2(v.gross * (s.vacDays / i.days));
    sumPrevVacGross = round2(sumPrevVacGross + vacGross);
    const t = tablesFor(s.y).tables;
    const saldo = s.worked > 0 ? round2((i.salary / s.dim) * s.worked) : 0;
    const compTotalInss = calcInss(round2(vacGross + saldo), t);
    return { ...s, vacGross, t, saldo, compTotalInss };
  });

  // Recibo de férias: INSS sobre o bruto total das férias (bate com /ferias e holerite real)
  const receiptDetail = `${i.days} dias + 1/3${i.soldDays > 0 ? ` + ${i.soldDays}d abono` : ''}${v.thirteenthAdvance > 0 ? ' + 1ª parc. 13º' : ''}, já com descontos`;
  events.push({
    date: pay,
    title: 'Pagamento das férias',
    amount: round2(v.totalNet),
    detail: receiptDetail,
  });

  // Rateio do INSS já retido no recibo entre as competências (limitado ao INSS devido em cada mês)
  const compTotals = slices.map((s) => s.compTotalInss);
  const credits = slices.map(() => 0);
  let remaining = v.inss;
  let uncapped = slices.map((_, idx) => idx);
  while (remaining > 0.005 && uncapped.length > 0) {
    const weightSum = uncapped.reduce((acc, idx) => acc + slices[idx].vacGross, 0);
    if (weightSum <= 0) break;
    let cappedAny = false;
    let distributed = 0;
    const nextUncapped: number[] = [];
    uncapped.forEach((idx, pos) => {
      const share =
        pos === uncapped.length - 1
          ? round2(remaining - distributed)
          : round2(remaining * (slices[idx].vacGross / weightSum));
      const room = round2(compTotals[idx] - credits[idx]);
      if (share >= room) {
        credits[idx] = compTotals[idx];
        distributed = round2(distributed + room);
        cappedAny = true;
      } else {
        credits[idx] = round2(credits[idx] + share);
        distributed = round2(distributed + share);
        nextUncapped.push(idx);
      }
    });
    remaining = round2(remaining - distributed);
    if (!cappedAny) break;
    uncapped = nextUncapped;
  }

  slices.forEach((s, idx) => {
    const saldoInss = Math.max(0, round2(s.compTotalInss - credits[idx]));
    const irrf =
      s.saldo > 0
        ? calcIrrf(
            { taxableIncome: s.saldo, inss: saldoInss, dependents: i.dependents, alimony: 0 },
            s.t,
          ).tax
        : 0;
    const netBeforeAdv = round2(s.saldo - saldoInss - irrf);

    const advDate = i.advance ? `${s.y}-${pad(s.m)}-${pad(Math.min(i.advance.day, s.dim))}` : null;
    const advOutsideVac =
      advDate !== null && (diffDays(advDate, i.start) > 0 || diffDays(advDate, end) < 0);
    const advEffective =
      advOutsideVac && i.advance && i.advance.amount > 0 && s.worked > 0
        ? Math.min(i.advance.amount, Math.max(0, netBeforeAdv))
        : 0;
    if (advEffective > 0) {
      events.push({
        date: advDate!,
        title: `Adiantamento de ${MONTHS[s.m - 1]}`,
        amount: round2(advEffective),
        detail:
          advEffective < i.advance!.amount
            ? 'Limitado ao saldo de salário do mês'
            : 'Parte do salário paga no meio do mês',
      });
    }

    const other = round2(i.otherDeductions ?? 0);
    const net = round2(netBeforeAdv - advEffective - other);
    const [ny, nm] = s.m === 12 ? [s.y + 1, 1] : [s.y, s.m + 1];
    const detail =
      s.worked === 0
        ? other > 0
          ? 'Sem dias trabalhados; descontos fixos ficam negativos no mês'
          : 'Mês inteiro de férias (já pago adiantado)'
        : `${s.worked}/${s.dim} dias trabalhados · INSS da competência, IR${advEffective > 0 ? ', vale' : ''}${other > 0 ? ', descontos fixos' : ''}`;
    events.push({
      date: paydayDate(ny, nm),
      title: `Salário de ${MONTHS[s.m - 1]}`,
      amount: net,
      detail,
    });
  });

  return {
    events: events.sort((a, b) => a.date.localeCompare(b.date)),
    tableYear: v.tableYear,
    fallback: v.fallback,
  };
}

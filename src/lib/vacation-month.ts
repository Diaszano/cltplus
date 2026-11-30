import { addDays, daysInMonth, diffDays, MONTHS, weekday } from './calendar/dates';
import { holidayOn, type CalendarOptions } from './calendar/holidays';
import { calcInss } from './inss';
import { calcIrrf } from './irrf';
import { round2 } from './money';
import { rulesFor, tablesForPeriod, type TaxPeriod } from './tables';
import { calcVacation } from './vacation';

const pad = (n: number) => String(n).padStart(2, '0');

export type TimelineEvent = {
  date: string;
  title: string;
  amount: number;
  detail: string;
  unavailable?: boolean;
};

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
  calendar?: CalendarOptions;
}): { events: TimelineEvent[]; tableYear: number; fallback: boolean; periods: TaxPeriod[] } {
  const events: TimelineEvent[] = [];
  const holiday = (iso: string) => holidayOn(iso, i.calendar ?? { carnival: false });
  const explain = (holidays: Set<string>) =>
    holidays.size ? ` · Data ajustada por: ${[...holidays].join(', ')}` : '';

  let pay = addDays(i.start, -2);
  const vacationHolidays = new Set<string>();
  while (true) {
    const day = weekday(pay);
    const name = holiday(pay);
    if (day !== 0 && day !== 6 && !name) break;
    if (day !== 0 && day !== 6 && name) vacationHolidays.add(name);
    pay = addDays(pay, -1);
  }
  const payYear = +pay.slice(0, 4);
  const periods: TaxPeriod[] = [{ competence: i.start.slice(0, 7), paidOn: pay }];
  const v = calcVacation({
    salary: i.salary,
    days: i.days,
    soldDays: i.soldDays,
    averageExtras: i.averageExtras ?? 0,
    dependents: i.dependents,
    alimony: i.alimony ?? 0,
    advanceThirteenth: i.advanceThirteenth ?? false,
    year: payYear,
    period: periods[0],
  });

  const end = addDays(i.start, i.days - 1);
  const nthBusinessDay = (y: number, m: number, n: number) => {
    let d = `${y}-${pad(m)}-01`;
    const holidays = new Set<string>();
    for (let c = 0; ; d = addDays(d, 1)) {
      if (weekday(d) === 0) continue;
      const name = holiday(d);
      if (name) holidays.add(name);
      else if (++c === n) return { date: d, holidays };
    }
  };
  const paydayDate = (y: number, m: number) =>
    i.paydayType === 'calendar'
      ? {
          date: `${y}-${pad(m)}-${pad(Math.min(i.payday, daysInMonth(y, m)))}`,
          holidays: new Set<string>(),
        }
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
    const [nextYear, nextMonth] = s.m === 12 ? [s.y + 1, 1] : [s.y, s.m + 1];
    const payment = paydayDate(nextYear, nextMonth);
    const period = { competence: `${s.y}-${pad(s.m)}`, paidOn: payment.date };
    const rules = tablesForPeriod(s.y, period);
    periods.push(period);
    const t = rules.tables;
    const saldo = s.worked > 0 ? round2((i.salary / s.dim) * s.worked) : 0;
    const compTotalInss = calcInss(round2(vacGross + saldo), t);
    return {
      ...s,
      vacGross,
      t,
      saldo,
      compTotalInss,
      payment,
      fallback: !rules.rules?.inss || (saldo > 0 && !rules.rules?.irrf),
    };
  });

  // Vacation receipt: INSS on the full vacation gross (matches /ferias and a real payslip)
  const receiptDetail = `${i.days} dias + 1/3${i.soldDays > 0 ? ` + ${i.soldDays}d abono` : ''}${v.thirteenthAdvance > 0 ? ' + 1ª parc. 13º' : ''}, com retenção estimada no recibo`;
  events.push({
    date: pay,
    title: 'Pagamento das férias',
    amount: round2(v.totalNet),
    unavailable: v.fallback,
    detail: receiptDetail + explain(vacationHolidays),
  });

  // Split the INSS already withheld on the receipt across competence months (capped at the INSS due each month)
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

  const inssCovered = periods.every(({ competence }) => rulesFor(competence, pay).inss !== null);
  slices.forEach((s, idx) => {
    const unavailable = s.worked > 0 && (s.fallback || v.fallback || !inssCovered);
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
        unavailable,
        detail:
          advEffective < i.advance!.amount
            ? 'Limitado ao saldo de salário do mês'
            : 'Parte do salário paga no meio do mês',
      });
    }

    const other = round2(i.otherDeductions ?? 0);
    const net = round2(netBeforeAdv - advEffective - other);
    const detail =
      s.worked === 0
        ? other > 0
          ? 'Sem dias trabalhados; descontos fixos ficam negativos no mês'
          : 'Mês inteiro de férias (já pago adiantado)'
        : `${s.worked}/${s.dim} dias trabalhados · INSS da competência, IR${advEffective > 0 ? ', vale' : ''}${other > 0 ? ', descontos fixos' : ''}`;
    const payment = s.payment;
    events.push({
      date: payment.date,
      title: `Salário de ${MONTHS[s.m - 1]}`,
      amount: net,
      unavailable,
      detail: detail + explain(payment.holidays),
    });
  });

  return {
    events: events.sort((a, b) => a.date.localeCompare(b.date)),
    tableYear: v.tableYear,
    fallback: v.fallback || slices.some((s) => s.fallback),
    periods,
  };
}

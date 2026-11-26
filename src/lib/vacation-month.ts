import { addDays, daysInMonth, diffDays, weekday } from './calendar/dates';
import { holidaysBH } from './calendar/holidays';
import { calcInss } from './inss';
import { round2 } from './money';
import { tablesFor } from './tables';
import { calcVacation } from './vacation';

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const holiday = (iso: string) => holidaysBH(+iso.slice(0, 4), { carnival: false }).has(iso);
const pad = (n: number) => String(n).padStart(2, '0');

export type TimelineEvent = { date: string; title: string; amount: number; detail: string };

export function calcVacationMonth(i: {
  salary: number; start: string; days: number; soldDays: number; dependents: number; payday: number;
  advance?: { amount: number; day: number };
}): { events: TimelineEvent[] } {
  const events: TimelineEvent[] = [];

  let pay = addDays(i.start, -2);
  while (weekday(pay) === 0 || weekday(pay) === 6 || holiday(pay)) pay = addDays(pay, -1);
  const v = calcVacation({ salary: i.salary, days: i.days, soldDays: i.soldDays, averageExtras: 0, dependents: i.dependents, year: +pay.slice(0, 4) });
  events.push({ date: pay, title: 'Pagamento das férias', amount: round2(v.totalNet), detail: `${i.days} dias + 1/3, já com descontos` });

  const end = addDays(i.start, i.days - 1);
  const nthBusinessDay = (y: number, m: number, n: number) => {
    let d = `${y}-${pad(m)}-01`;
    for (let c = 0; ; d = addDays(d, 1)) {
      if (weekday(d) !== 0 && !holiday(d) && ++c === n) return d;
    }
  };

  // iterate months touched by [start, end]
  let y = +i.start.slice(0, 4), m = +i.start.slice(5, 7);
  const endKey = +end.slice(0, 4) * 12 + +end.slice(5, 7);
  for (; y * 12 + m <= endKey; m === 12 ? (y++, m = 1) : m++) {
    const first = `${y}-${pad(m)}-01`;
    const last = `${y}-${pad(m)}-${pad(daysInMonth(y, m))}`;
    const from = diffDays(first, i.start) > 0 ? i.start : first;
    const to = diffDays(last, end) < 0 ? end : last;
    const vacDays = diffDays(from, to) + 1;
    const worked = Math.max(0, 30 - vacDays);

    const advDate = i.advance ? `${y}-${pad(m)}-${pad(i.advance.day)}` : null;
    const advPaid = advDate !== null && (diffDays(advDate, i.start) > 0 || diffDays(advDate, end) < 0);
    if (advPaid) events.push({ date: advDate!, title: `Adiantamento de ${MONTHS[m - 1]}`, amount: round2(i.advance!.amount), detail: 'Parte do salário paga no meio do mês' });

    // shortcut: INSS só sobre o saldo, sem juntar com as férias da competência. Trocar pela regra da competência quando houver validação com um holerite real.
    const saldo = (i.salary / 30) * worked;
    const net = saldo - calcInss(saldo, tablesFor(y).tables) - (advPaid ? i.advance!.amount : 0);
    const [ny, nm] = m === 12 ? [y + 1, 1] : [y, m + 1];
    events.push({ date: nthBusinessDay(ny, nm, i.payday), title: `Salário de ${MONTHS[m - 1]}`, amount: round2(net), detail: `${worked} dias trabalhados, menos INSS` });
  }
  return { events: events.sort((a, b) => a.date.localeCompare(b.date)) };
}

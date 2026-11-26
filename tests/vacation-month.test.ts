import { describe, expect, it } from 'bun:test';
import { calcVacationMonth } from '../src/lib/vacation-month';
import { calcInss } from '../src/lib/inss';
import { round2 } from '../src/lib/money';
import { tablesFor } from '../src/lib/tables';

describe('calcVacationMonth', () => {
  it('timeline across two months', () => {
    const r = calcVacationMonth({ salary: 4500, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5 });
    expect(r.events.map(e => [e.date, e.title, e.amount])).toEqual([
      ['2027-07-09', 'Pagamento das férias', 4973.39],
      ['2027-08-06', 'Salário de julho', round2(1650 - calcInss(1650, tablesFor(2027).tables))],
      ['2027-09-06', 'Salário de agosto', round2(2850 - calcInss(2850, tablesFor(2027).tables))],
    ]);
  });
  it('crosses the year', () => {
    const dec = calcVacationMonth({ salary: 4500, start: '2027-12-20', days: 20, soldDays: 0, dependents: 0, payday: 5 });
    expect(dec.events.map(e => e.title)).toEqual(['Pagamento das férias', 'Salário de dezembro', 'Salário de janeiro']);
  });
  it('advance is its own event and is deducted', () => {
    const r = calcVacationMonth({ salary: 4500, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5, advance: { amount: 500, day: 5 } });
    expect(r.events.some(e => e.title === 'Adiantamento de agosto')).toBe(false); // day 5 is inside the vacation
    expect(r.events.some(e => e.date === '2027-07-05' && e.title === 'Adiantamento de julho')).toBe(true);
    expect(r.events.find(e => e.title === 'Salário de julho')!.amount).toBe(round2(1650 - calcInss(1650, tablesFor(2027).tables) - 500));
  });
});

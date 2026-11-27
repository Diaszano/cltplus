import { describe, expect, it } from 'bun:test';
import { calcVacationMonth } from '../src/lib/vacation-month';
import { calcInss } from '../src/lib/inss';
import { calcIrrf } from '../src/lib/irrf';
import { calcVacation } from '../src/lib/vacation';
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
  it('post-vacation salary also discounts IRRF', () => {
    const r = calcVacationMonth({ salary: 15000, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5 });
    const t = tablesFor(2027).tables;
    const saldo = 15000 / 30 * 19; // August: 11 vacation days (01-11), 19 salary days
    const inss = calcInss(saldo, t);
    const { tax } = calcIrrf({ taxableIncome: saldo, inss, dependents: 0, alimony: 0 }, t);
    expect(tax).toBeGreaterThan(0);
    const aug = r.events.find(e => e.title === 'Salário de agosto')!;
    expect(aug.amount).toBe(round2(saldo - inss - tax));
    expect(aug.detail).toBe('19 dias de salário, menos INSS e IR');
  });
  it('forwards dependents and average extras to the vacation pay', () => {
    const r = calcVacationMonth({ salary: 9000, start: '2027-07-13', days: 30, soldDays: 0, dependents: 2, averageExtras: 500, payday: 5 });
    const v = calcVacation({ salary: 9000, days: 30, soldDays: 0, averageExtras: 500, dependents: 2, year: 2027 });
    expect(r.events.find(e => e.title === 'Pagamento das férias')!.amount).toBe(v.totalNet);
  });
  it('skips a zero advance', () => {
    const r = calcVacationMonth({ salary: 4500, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5, advance: { amount: 0, day: 5 } });
    expect(r.events.some(e => e.title.startsWith('Adiantamento'))).toBe(false);
  });
});

import { describe, expect, it } from 'bun:test';
import { calcVacationMonth } from '../src/lib/vacation-month';
import { calcInss } from '../src/lib/inss';
import { calcIrrf } from '../src/lib/irrf';
import { round2 } from '../src/lib/money';
import { tablesFor } from '../src/lib/tables';

describe('calcVacationMonth', () => {
  it('timeline across two months using real daysInMonth and competence INSS', () => {
    const t = tablesFor(2027).tables;
    const r = calcVacationMonth({ salary: 4500, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5 });

    const vacInssJul = calcInss(3800, t);
    const vacInssAug = calcInss(2200, t);
    const receiptInss = round2(vacInssJul + vacInssAug);
    const receiptIrrf = calcIrrf({ taxableIncome: 6000, inss: receiptInss, dependents: 0, alimony: 0 }, t).tax;
    const receiptNet = round2(6000 - receiptInss - receiptIrrf);

    const saldoJul = round2((4500 / 31) * 12);
    const saldoInssJul = round2(calcInss(round2(3800 + saldoJul), t) - vacInssJul);
    const netJul = round2(saldoJul - saldoInssJul);

    const saldoAug = round2((4500 / 31) * 20);
    const saldoInssAug = round2(calcInss(round2(2200 + saldoAug), t) - vacInssAug);
    const netAug = round2(saldoAug - saldoInssAug);

    expect(r.events.map(e => [e.date, e.title, e.amount])).toEqual([
      ['2027-07-09', 'Pagamento das férias', receiptNet],
      ['2027-08-06', 'Salário de julho', netJul],
      ['2027-09-06', 'Salário de agosto', netAug],
    ]);
  });

  it('crosses the year', () => {
    const dec = calcVacationMonth({ salary: 4500, start: '2027-12-20', days: 20, soldDays: 0, dependents: 0, payday: 5 });
    expect(dec.events.map(e => e.title)).toEqual(['Pagamento das férias', 'Salário de dezembro', 'Salário de janeiro']);
  });

  it('advance is its own event and is deducted, capped when worked days are few', () => {
    const r = calcVacationMonth({ salary: 4500, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5, advance: { amount: 500, day: 5 } });
    expect(r.events.some(e => e.title === 'Adiantamento de agosto')).toBe(false);
    expect(r.events.some(e => e.date === '2027-07-05' && e.title === 'Adiantamento de julho')).toBe(true);
    const jul = r.events.find(e => e.title === 'Salário de julho')!;
    const t = tablesFor(2027).tables;
    const saldoJul = round2((4500 / 31) * 12);
    const saldoInssJul = round2(calcInss(round2(3800 + saldoJul), t) - calcInss(3800, t));
    expect(jul.amount).toBe(round2(saldoJul - saldoInssJul - 500));

    // When advance exceeds net salary of worked days, it caps at net salary
    const capped = calcVacationMonth({ salary: 4500, start: '2027-07-03', days: 30, soldDays: 0, dependents: 0, payday: 5, advance: { amount: 2000, day: 1 } });
    const advJul = capped.events.find(e => e.title === 'Adiantamento de julho')!;
    const salJul = capped.events.find(e => e.title === 'Salário de julho')!;
    expect(advJul.amount).toBeLessThan(2000);
    expect(salJul.amount).toBe(0);
  });

  it('respects monthly INSS cap on high salaries and discounts IRRF', () => {
    const r = calcVacationMonth({ salary: 15000, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5 });
    const t = tablesFor(2027).tables;
    // July: 19 vacation days -> vacGross = 12666.67 (already above INSS ceiling!), so July closing INSS = 0
    const saldoJul = round2((15000 / 31) * 12);
    const irrfJul = calcIrrf({ taxableIncome: saldoJul, inss: 0, dependents: 0, alimony: 0 }, t).tax;
    const jul = r.events.find(e => e.title === 'Salário de julho')!;
    expect(jul.amount).toBe(round2(saldoJul - irrfJul));
  });

  it('uses real days in February (28 days) and 31-day months', () => {
    const feb28 = calcVacationMonth({ salary: 4500, start: '2027-02-01', days: 28, soldDays: 0, dependents: 0, payday: 5 });
    const salFeb28 = feb28.events.find(e => e.title === 'Salário de fevereiro')!;
    expect(salFeb28.amount).toBe(0);

    const feb10 = calcVacationMonth({ salary: 2800, start: '2027-02-01', days: 10, soldDays: 0, dependents: 0, payday: 5 });
    const salFeb10 = feb10.events.find(e => e.title === 'Salário de fevereiro')!;
    expect(salFeb10.detail).toContain('18/28 dias trabalhados');

    const jul30 = calcVacationMonth({ salary: 3100, start: '2027-07-01', days: 30, soldDays: 0, dependents: 0, payday: 5 });
    const salJul30 = jul30.events.find(e => e.title === 'Salário de julho')!;
    expect(salJul30.detail).toContain('1/31 dias trabalhados');
    expect(salJul30.amount).toBeGreaterThan(0);
  });

  it('supports fixed monthly deductions, alimony, and 13th 1st installment', () => {
    const base = calcVacationMonth({ salary: 6000, start: '2027-07-01', days: 20, soldDays: 0, dependents: 0, payday: 5 });
    const extra = calcVacationMonth({
      salary: 6000, start: '2027-07-01', days: 20, soldDays: 0, dependents: 0,
      alimony: 500, advanceThirteenth: true, otherDeductions: 300, payday: 5,
    });
    const vacBase = base.events.find(e => e.title === 'Pagamento das férias')!;
    const vacExtra = extra.events.find(e => e.title === 'Pagamento das férias')!;
    expect(vacExtra.amount).toBeGreaterThan(vacBase.amount);
    expect(vacExtra.detail).toContain('+ 1ª parc. 13º');

    const salBase = base.events.find(e => e.title === 'Salário de julho')!;
    const salExtra = extra.events.find(e => e.title === 'Salário de julho')!;
    expect(salExtra.amount).toBe(round2(salBase.amount - 300));
  });

  it('skips a zero advance', () => {
    const r = calcVacationMonth({ salary: 4500, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5, advance: { amount: 0, day: 5 } });
    expect(r.events.some(e => e.title.startsWith('Adiantamento'))).toBe(false);
  });
});

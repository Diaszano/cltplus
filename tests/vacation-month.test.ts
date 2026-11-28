import { describe, expect, it } from 'bun:test';
import { calcVacationMonth } from '../src/lib/vacation-month';
import { calcInss } from '../src/lib/inss';
import { calcIrrf } from '../src/lib/irrf';
import { calcVacation } from '../src/lib/vacation';
import { round2 } from '../src/lib/money';
import { tablesFor } from '../src/lib/tables';

describe('calcVacationMonth', () => {
  it('explains when a local holiday moves the payment earlier', () => {
    const input = {
      salary: 4500,
      start: '2026-12-10',
      days: 30,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    };
    const bh = calcVacationMonth({ ...input, calendar: { city: 'bh', carnival: false } }).events[0];
    const sp = calcVacationMonth({ ...input, calendar: { city: 'sp', carnival: false } }).events[0];
    expect(bh.date).toBe('2026-12-07');
    expect(bh.detail).toContain('Imaculada Conceição');
    expect(sp.date).toBe('2026-12-08');
  });

  it('timeline across two months matches receipt INSS and allocates credit across competences', () => {
    const t = tablesFor(2027).tables;
    const r = calcVacationMonth({
      salary: 4500,
      start: '2027-07-13',
      days: 30,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    const v = calcVacation({
      salary: 4500,
      days: 30,
      soldDays: 0,
      averageExtras: 0,
      dependents: 0,
      year: 2027,
    });

    const saldoJul = round2((4500 / 31) * 12);
    const compJul = calcInss(round2(3800 + saldoJul), t);
    const creditJul = round2(v.inss * (3800 / 6000));
    const saldoInssJul = round2(compJul - creditJul);
    const netJul = round2(saldoJul - saldoInssJul);

    const saldoAug = round2((4500 / 31) * 20);
    const compAug = calcInss(round2(2200 + saldoAug), t);
    const creditAug = round2(v.inss - creditJul);
    const saldoInssAug = round2(compAug - creditAug);
    const netAug = round2(saldoAug - saldoInssAug);

    expect(r.events.map((e) => [e.date, e.title, e.amount])).toEqual([
      ['2027-07-09', 'Pagamento das férias', v.totalNet],
      ['2027-08-06', 'Salário de julho', netJul],
      ['2027-09-06', 'Salário de agosto', netAug],
    ]);
  });

  it('matches real holerite receipt INSS for 15-day split vacation (Dec 28 -> Jan 11)', () => {
    const t = tablesFor(2026).tables;
    const r = calcVacationMonth({
      salary: 5525,
      start: '2026-12-28',
      days: 15,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    const vac = r.events.find((e) => e.title === 'Pagamento das férias')!;
    expect(vac.amount).toBe(3352.73); // 3683.33 bruto - 330.60 INSS

    const dec = r.events.find((e) => e.title === 'Salário de dezembro')!;
    const jan = r.events.find((e) => e.title === 'Salário de janeiro')!;
    const saldoDec = round2((5525 / 31) * 27);
    const saldoJan = round2((5525 / 31) * 20);
    const vacDec = round2(3683.33 * (4 / 15));
    const vacJan = round2(3683.33 - vacDec);
    const totalExpectedInss = round2(
      calcInss(round2(vacDec + saldoDec), t) + calcInss(round2(vacJan + saldoJan), t),
    );
    // Sum of receipt + Dec + Jan INSS equals sum of competence INSS
    const irDec = calcIrrf(
      {
        taxableIncome: saldoDec,
        inss: round2(calcInss(round2(vacDec + saldoDec), t) - round2(330.6 * (vacDec / 3683.33))),
        dependents: 0,
        alimony: 0,
      },
      t,
    ).tax;
    const irJan = calcIrrf(
      {
        taxableIncome: saldoJan,
        inss: round2(
          calcInss(round2(vacJan + saldoJan), t) -
            round2(330.6 - round2(330.6 * (vacDec / 3683.33))),
        ),
        dependents: 0,
        alimony: 0,
      },
      t,
    ).tax;
    const actualTotalInss = round2(
      330.6 + (saldoDec - irDec - dec.amount) + (saldoJan - irJan - jan.amount),
    );
    expect(actualTotalInss).toBe(totalExpectedInss);
  });

  it('crosses the year', () => {
    const dec = calcVacationMonth({
      salary: 4500,
      start: '2027-12-20',
      days: 20,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    expect(dec.events.map((e) => e.title)).toEqual([
      'Pagamento das férias',
      'Salário de dezembro',
      'Salário de janeiro',
    ]);
  });

  it('advance is its own event and is deducted, capped when worked days are few', () => {
    const r = calcVacationMonth({
      salary: 4500,
      start: '2027-07-13',
      days: 30,
      soldDays: 0,
      dependents: 0,
      payday: 5,
      advance: { amount: 500, day: 5 },
    });
    expect(r.events.some((e) => e.title === 'Adiantamento de agosto')).toBe(false);
    expect(
      r.events.some((e) => e.date === '2027-07-05' && e.title === 'Adiantamento de julho'),
    ).toBe(true);
    const jul = r.events.find((e) => e.title === 'Salário de julho')!;
    const t = tablesFor(2027).tables;
    const v = calcVacation({
      salary: 4500,
      days: 30,
      soldDays: 0,
      averageExtras: 0,
      dependents: 0,
      year: 2027,
    });
    const saldoJul = round2((4500 / 31) * 12);
    const saldoInssJul = round2(
      calcInss(round2(3800 + saldoJul), t) - round2(v.inss * (3800 / 6000)),
    );
    expect(jul.amount).toBe(round2(saldoJul - saldoInssJul - 500));

    // When advance exceeds net salary of worked days, it caps at net salary
    const capped = calcVacationMonth({
      salary: 4500,
      start: '2027-07-03',
      days: 30,
      soldDays: 0,
      dependents: 0,
      payday: 5,
      advance: { amount: 2000, day: 1 },
    });
    const advJul = capped.events.find((e) => e.title === 'Adiantamento de julho')!;
    const salJul = capped.events.find((e) => e.title === 'Salário de julho')!;
    expect(advJul.amount).toBeLessThan(2000);
    expect(salJul.amount).toBe(0);
  });

  it('caps receipt INSS at monthly ceiling and redistributes credit across competences', () => {
    const r = calcVacationMonth({
      salary: 15000,
      start: '2027-07-13',
      days: 30,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    const v = calcVacation({
      salary: 15000,
      days: 30,
      soldDays: 0,
      averageExtras: 0,
      dependents: 0,
      year: 2027,
    });
    const t = tablesFor(2027).tables;
    const vac = r.events.find((e) => e.title === 'Pagamento das férias')!;
    expect(vac.amount).toBe(v.totalNet);

    // Total INSS across receipt + July + August equals 2x monthly ceiling (both months hit ceiling)
    const ceiling = calcInss(100000, t);
    const saldoJul = round2((15000 / 31) * 12);
    const saldoAug = round2((15000 / 31) * 20);
    const jul = r.events.find((e) => e.title === 'Salário de julho')!;
    const aug = r.events.find((e) => e.title === 'Salário de agosto')!;
    const creditJul = round2(v.inss * (12666.67 / 20000));
    const creditAug = round2(v.inss - creditJul);
    const inssJul = round2(ceiling - creditJul);
    const inssAug = round2(ceiling - creditAug);
    const irJul = calcIrrf(
      { taxableIncome: saldoJul, inss: inssJul, dependents: 0, alimony: 0 },
      t,
    ).tax;
    const irAug = calcIrrf(
      { taxableIncome: saldoAug, inss: inssAug, dependents: 0, alimony: 0 },
      t,
    ).tax;
    expect(jul.amount).toBe(round2(saldoJul - inssJul - irJul));
    expect(aug.amount).toBe(round2(saldoAug - inssAug - irAug));
    expect(round2(v.inss + inssJul + inssAug)).toBe(round2(2 * ceiling));
  });

  it('uses real days in February (28 days) and 31-day months', () => {
    const feb28 = calcVacationMonth({
      salary: 4500,
      start: '2027-02-01',
      days: 28,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    const salFeb28 = feb28.events.find((e) => e.title === 'Salário de fevereiro')!;
    expect(salFeb28.amount).toBe(0);

    const feb10 = calcVacationMonth({
      salary: 2800,
      start: '2027-02-01',
      days: 10,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    const salFeb10 = feb10.events.find((e) => e.title === 'Salário de fevereiro')!;
    expect(salFeb10.detail).toContain('18/28 dias trabalhados');

    const jul30 = calcVacationMonth({
      salary: 3100,
      start: '2027-07-01',
      days: 30,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    const salJul30 = jul30.events.find((e) => e.title === 'Salário de julho')!;
    expect(salJul30.detail).toContain('1/31 dias trabalhados');
    expect(salJul30.amount).toBeGreaterThan(0);
  });

  it('supports fixed monthly deductions, alimony, and 13th 1st installment', () => {
    const base = calcVacationMonth({
      salary: 6000,
      start: '2027-07-01',
      days: 20,
      soldDays: 0,
      dependents: 0,
      payday: 5,
    });
    const extra = calcVacationMonth({
      salary: 6000,
      start: '2027-07-01',
      days: 20,
      soldDays: 0,
      dependents: 0,
      alimony: 500,
      advanceThirteenth: true,
      otherDeductions: 300,
      payday: 5,
    });
    const vacBase = base.events.find((e) => e.title === 'Pagamento das férias')!;
    const vacExtra = extra.events.find((e) => e.title === 'Pagamento das férias')!;
    expect(vacExtra.amount).toBeGreaterThan(vacBase.amount);
    expect(vacExtra.detail).toContain('+ 1ª parc. 13º');

    const salBase = base.events.find((e) => e.title === 'Salário de julho')!;
    const salExtra = extra.events.find((e) => e.title === 'Salário de julho')!;
    expect(salExtra.amount).toBe(round2(salBase.amount - 300));
  });

  it('skips a zero advance', () => {
    const r = calcVacationMonth({
      salary: 4500,
      start: '2027-07-13',
      days: 30,
      soldDays: 0,
      dependents: 0,
      payday: 5,
      advance: { amount: 0, day: 5 },
    });
    expect(r.events.some((e) => e.title.startsWith('Adiantamento'))).toBe(false);
  });
});

it('keeps a covered vacation receipt visible when the following salary has no IRRF table', () => {
  const result = calcVacationMonth({
    salary: 3225,
    start: '2026-12-14',
    days: 10,
    soldDays: 0,
    dependents: 0,
    payday: 5,
  });
  expect(result.events.find((event) => event.title === 'Pagamento das férias')?.unavailable).toBe(
    false,
  );
  expect(result.events.find((event) => event.title === 'Salário de dezembro')?.unavailable).toBe(
    true,
  );
});

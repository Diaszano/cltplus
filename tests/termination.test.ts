import { describe, expect, it } from 'bun:test';
import { calcInss } from '../src/lib/inss';
import { calcIrrf } from '../src/lib/irrf';
import { round2 } from '../src/lib/money';
import { tablesFor } from '../src/lib/tables';
import { calcTermination } from '../src/lib/termination';

const t2026 = tablesFor(2026).tables;

describe('calcTermination', () => {
  it('sem-justa-causa with indenizado notice projects 13th/vacation and pays 40% FGTS fine', () => {
    const r = calcTermination({
      salary: 4500,
      admissionDate: '2024-03-01',
      terminationDate: '2026-06-15',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      hasAccruedVacation: false,
      fgtsBalance: 10000,
      dependents: 0,
    });
    // 2 complete years -> 30 + 6 = 36 notice days; projectedEnd = 2026-07-21
    expect(r.completeYears).toBe(2);
    expect(r.noticeDays).toBe(36);
    expect(r.projectedEnd).toBe('2026-07-21');
    expect(r.noticePay).toBe(5400);
    // 15/30 days in June
    expect(r.daysWorked).toBe(15);
    expect(r.salaryBalance).toBe(2250);
    // Jan..Jul 2026 (July has 21 >= 15 days) = 7/12
    expect(r.thirteenthMonths).toBe(7);
    expect(r.thirteenthProp).toBe(2625);
    // Aquistive period 2026-03-01..2026-07-21 -> Mar, Apr, May, Jun (4 full) + 21d (>=15) = 5/12
    expect(r.propVacationMonths).toBe(5);
    expect(r.propVacation).toBe(1875);
    expect(r.propVacationThird).toBe(625);
    // INSS only on salaryBalance (2250) and 13th (2625), NOT on notice or vacation
    expect(r.inssSalary).toBe(calcInss(2250, t2026));
    expect(r.inssThirteenth).toBe(calcInss(2625, t2026));
    expect(r.fgtsFineRate).toBe(0.4);
    expect(r.unemploymentInsurance).toBe('Pode ter direito');
    expect(r.fgtsWithdrawable).toBe(r.fgtsBase + r.fgtsFine);
  });

  it('pedido-demissao with indenizado notice deducts 30 days and allows no FGTS withdrawal', () => {
    const r = calcTermination({
      salary: 4500,
      admissionDate: '2024-01-10',
      terminationDate: '2026-05-20',
      reason: 'pedido-demissao',
      noticeType: 'indenizado',
      hasAccruedVacation: true,
      fgtsBalance: 8000,
      dependents: 0,
    });
    expect(r.noticePay).toBe(0);
    expect(r.noticeDeduction).toBe(4500);
    expect(r.accruedVacation).toBe(4500);
    expect(r.accruedVacationThird).toBe(1500);
    expect(r.propVacationMonths).toBe(4);
    expect(r.fgtsFine).toBe(0);
    expect(r.fgtsWithdrawable).toBe(0);
    expect(r.unemploymentInsurance).toBe('Sem direito por este motivo de rescisão');
  });

  it('justa-causa pays only salary balance and accrued vacation', () => {
    const r = calcTermination({
      salary: 3000,
      admissionDate: '2023-02-01',
      terminationDate: '2026-08-10',
      reason: 'justa-causa',
      noticeType: 'indenizado',
      hasAccruedVacation: true,
      thirteenthAdvancePaid: 1500,
      dependents: 0,
    });
    expect(r.unemploymentInsurance).toBe('Sem direito por este motivo de rescisão');
    expect(r.salaryBalance).toBe(967.74); // 3000 / 31 * 10
    expect(r.noticePay).toBe(0);
    expect(r.thirteenthProp).toBe(0);
    expect(r.thirteenthAdvance).toBe(0);
    expect(r.propVacation).toBe(0);
    expect(r.accruedVacation).toBe(3000);
    expect(r.accruedVacationThird).toBe(1000);
    expect(r.fgtsFine).toBe(0);
    expect(r.fgtsWithdrawable).toBe(0);
  });

  it('acordo (Art. 484-A) pays 50% indemnified notice, 20% FGTS fine, 80% withdrawal', () => {
    const r = calcTermination({
      salary: 3000,
      admissionDate: '2025-01-01',
      terminationDate: '2026-04-30',
      reason: 'acordo',
      noticeType: 'indenizado',
      hasAccruedVacation: false,
      fgtsBalance: 5000,
      dependents: 0,
    });
    // 1 complete year -> 33 days; 50% = 3300 / 2 = 1650
    expect(r.noticeDays).toBe(33);
    expect(r.noticePay).toBe(1650);
    expect(r.fgtsFineRate).toBe(0.2);
    expect(r.fgtsWithdrawable).toBeGreaterThan(0);
    expect(r.unemploymentInsurance).toBe('Sem direito por este motivo de rescisão');
  });

  it('handles edge cases: same-month hire/fire, 25y tenure (90d cap), Feb 29, 13th advance', () => {
    const sameMonth = calcTermination({
      salary: 3000,
      admissionDate: '2026-05-10',
      terminationDate: '2026-05-20',
      reason: 'sem-justa-causa',
      noticeType: 'dispensado',
      hasAccruedVacation: false,
      dependents: 0,
    });
    expect(sameMonth.daysWorked).toBe(11);
    expect(sameMonth.thirteenthMonths).toBe(0); // 11 < 15 days
    expect(sameMonth.propVacationMonths).toBe(0);

    const longTenure = calcTermination({
      salary: 5000,
      admissionDate: '2000-02-29',
      terminationDate: '2026-03-10',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      hasAccruedVacation: false,
      thirteenthAdvancePaid: 500,
      dependents: 0,
    });
    expect(longTenure.completeYears).toBe(26);
    expect(longTenure.noticeDays).toBe(90); // capped at 90
    expect(longTenure.thirteenthAdvance).toBe(500);
  });
});

describe('13º na virada do ano', () => {
  const contract = {
    salary: 12000,
    admissionDate: '2026-01-01',
    reason: 'sem-justa-causa',
    noticeType: 'indenizado',
    hasAccruedVacation: false,
    thirteenthAdvancePaid: 13000,
    dependents: 0,
  } as const;

  it('counts 14 projected days in January as zero avos', () => {
    const r = calcTermination({ ...contract, terminationDate: '2026-12-15' });
    expect(r.projectedEnd).toBe('2027-01-14');
    expect(r.thirteenthByYear.map(({ year, months }) => [year, months])).toEqual([[2026, 12]]);
    expect(r.thirteenthProp).toBe(12000);
  });

  it('counts the fifteenth projected day and settles both annual bases separately', () => {
    const r = calcTermination({ ...contract, terminationDate: '2026-12-16' });
    expect(r.projectedEnd).toBe('2027-01-15');
    const breakdown = r.thirteenthByYear.map((row) => [
      row.year,
      row.months,
      row.gross,
      row.advance,
    ]);
    expect(breakdown).toEqual([
      [2026, 12, 12000, 12000],
      [2027, 1, 1000, 0],
    ]);
    expect(r.thirteenthProp).toBe(13000);
    expect(r.thirteenthAdvance).toBe(12000);
    expect(r.inssThirteenth).toBe(round2(calcInss(12000, t2026) + calcInss(1000, t2026)));
    expect(r.thirteenthByYear[1].irrf).toBe(0);
    const annualTax = calcIrrf(
      { taxableIncome: 12000, inss: calcInss(12000, t2026), dependents: 0, alimony: 0 },
      t2026,
    ).tax;
    expect(r.irrfThirteenth).toBe(annualTax);
    expect(r.netTotal).toBe(round2(r.totalEarnings - r.totalDeductions));
    expect(r.fgtsMonth).toBe(round2((r.salaryBalance + r.noticePay + 13000) * 0.08));
  });
});

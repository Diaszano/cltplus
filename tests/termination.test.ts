import { describe, expect, it } from 'bun:test';
import { calcInss } from '../src/lib/inss';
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
    expect(r.hasUnemploymentInsurance).toBe(true);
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
    expect(r.hasUnemploymentInsurance).toBe(false);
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
    expect(r.hasUnemploymentInsurance).toBe(false);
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

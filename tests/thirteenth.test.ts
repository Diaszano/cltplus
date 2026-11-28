import { describe, expect, it } from 'bun:test';
import { round2 } from '../src/lib/money';
import { calcThirteenth } from '../src/lib/thirteenth';

describe('calcThirteenth', () => {
  it('calculates full 12/12 for R$ 4.500 in 2026 (exempt from IRRF <= 5000)', () => {
    const r = calcThirteenth({
      salary: 4500,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: 0,
      year: 2026,
    });
    expect(r.gross).toBe(4500);
    expect(r.firstInstallment).toBe(2250);
    expect(r.inss).toBe(431.51);
    expect(r.irrf).toBe(0);
    expect(r.secondInstallment).toBe(1818.49);
    expect(r.totalNet).toBe(4068.49);
  });

  it('applies 2026 partial IRRF reduction (R$ 6.000) and full table above R$ 7.350 (R$ 8.000)', () => {
    const r6k = calcThirteenth({
      salary: 6000,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: 0,
      year: 2026,
    });
    expect([r6k.gross, r6k.inss, r6k.irrf, r6k.irrfMethod]).toEqual([6000, 641.51, 385.1, 'legal']);
    expect(r6k.secondInstallment).toBe(round2(6000 - 3000 - 641.51 - 385.1));

    const r8k = calcThirteenth({
      salary: 8000,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: 2,
      alimony: 500,
      year: 2026,
    });
    expect(r8k.inss).toBe(921.51);
    expect(r8k.irrfReduction).toBe(0);
    expect(r8k.totalNet).toBe(round2(8000 - r8k.inss - r8k.irrf - 500));
  });

  it('calculates proportional months (7/12) with averageExtras', () => {
    const r = calcThirteenth({
      salary: 4200,
      monthsWorked: 7,
      averageExtras: 600,
      dependents: 0,
      year: 2026,
    });
    // (4200 + 600) * 7 / 12 = 2800
    expect(r.base).toBe(4800);
    expect(r.gross).toBe(2800);
    expect(r.firstInstallment).toBe(1400);
    expect(r.irrf).toBe(0);
    expect(r.totalNet).toBe(round2(2800 - r.inss));
  });

  it('returns error for invalid monthsWorked', () => {
    expect(
      calcThirteenth({
        salary: 4500,
        monthsWorked: 0,
        averageExtras: 0,
        dependents: 0,
        year: 2026,
      }).errors.monthsWorked,
    ).toBe('Informe de 1 a 12 meses trabalhados no ano.');
    expect(
      calcThirteenth({
        salary: 4500,
        monthsWorked: 13,
        averageExtras: 0,
        dependents: 0,
        year: 2026,
      }).gross,
    ).toBe(0);
    expect(
      calcThirteenth({
        salary: 4500,
        monthsWorked: 1.5,
        averageExtras: 0,
        dependents: 0,
        year: 2026,
      }).errors.monthsWorked,
    ).toBeDefined();
  });
});

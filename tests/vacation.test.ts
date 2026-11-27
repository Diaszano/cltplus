import { describe, expect, it } from 'bun:test';
import { round2 } from '../src/lib/money';
import { calcVacation } from '../src/lib/vacation';

const base = { salary: 4500, days: 30, soldDays: 0, averageExtras: 0, dependents: 0, year: 2026 };

describe('calcVacation', () => {
  it('30 days', () => {
    const v = calcVacation(base);
    expect([v.gross, v.inss, v.irrf, v.net]).toEqual([6000, 641.51, 385.1, 4973.39]);
  });
  it('sold days', () => {
    const s = calcVacation({ ...base, days: 20, soldDays: 10 });
    expect([s.gross, s.inss, s.irrf, s.allowance, s.allowanceThird, s.totalNet]).toEqual([
      4000, 368.6, 0, 1500, 500, 5631.4,
    ]);
  });
  it('errors', () => {
    const e = calcVacation({ ...base, soldDays: 12 });
    expect(e.errors.soldDays).toBe(
      'Você pode vender no máximo 10 dias (1/3 de 30). Ajuste para 10 ou menos.',
    );
    expect(e.gross).toBe(0);
    expect(calcVacation({ ...base, days: 3 }).errors.days).toBe(
      'As férias precisam ter de 5 a 30 dias.',
    );
    expect(calcVacation({ ...base, days: 25, soldDays: 10 }).errors.soldDays).toBe(
      'Férias e dias vendidos somam mais de 30 dias.',
    );
  });
  it('taxes 1/3 over abono pecuniario in IRRF (SC Cosit 209/2021) but not INSS', () => {
    const r = calcVacation({
      salary: 6000,
      days: 20,
      soldDays: 10,
      averageExtras: 0,
      dependents: 0,
      year: 2026,
    });
    const withoutAbonoThird = calcVacation({
      salary: 6000,
      days: 20,
      soldDays: 0,
      averageExtras: 0,
      dependents: 0,
      year: 2026,
    });
    expect(r.inss).toBe(withoutAbonoThird.inss);
    expect(r.irrfBase).toBe(round2(r.gross + r.allowanceThird));
    expect(r.irrf).toBeGreaterThan(withoutAbonoThird.irrf);
  });
  it('deducts alimony from IRRF legal base and net without reducing INSS', () => {
    const noAlim = calcVacation({
      salary: 8000,
      days: 30,
      soldDays: 0,
      averageExtras: 0,
      dependents: 0,
      year: 2026,
    });
    const withAlim = calcVacation({
      salary: 8000,
      days: 30,
      soldDays: 0,
      averageExtras: 0,
      dependents: 0,
      alimony: 1500,
      year: 2026,
    });
    expect(withAlim.inss).toBe(noAlim.inss);
    expect(withAlim.irrf).toBeLessThan(noAlim.irrf);
    expect(withAlim.totalNet).toBeLessThan(noAlim.totalNet);
  });
  it('adds 13th 1st installment (50%) without INSS or IRRF', () => {
    const no13 = calcVacation({
      salary: 6000,
      days: 30,
      soldDays: 0,
      averageExtras: 400,
      dependents: 0,
      year: 2026,
    });
    const with13 = calcVacation({
      salary: 6000,
      days: 30,
      soldDays: 0,
      averageExtras: 400,
      dependents: 0,
      advanceThirteenth: true,
      year: 2026,
    });
    expect(with13.thirteenthAdvance).toBe(3200);
    expect(with13.inss).toBe(no13.inss);
    expect(with13.irrf).toBe(no13.irrf);
    expect(with13.totalNet).toBe(round2(no13.totalNet + 3200));
  });
});

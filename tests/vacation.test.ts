import { describe, expect, it } from 'bun:test';
import { calcVacation } from '../src/lib/vacation';

const base = { salary: 4500, days: 30, soldDays: 0, averageExtras: 0, dependents: 0, year: 2026 };

describe('calcVacation', () => {
  it('30 days', () => {
    const v = calcVacation(base);
    expect([v.gross, v.inss, v.irrf, v.net]).toEqual([6000, 641.51, 385.10, 4973.39]);
  });
  it('sold days', () => {
    const s = calcVacation({ ...base, days: 20, soldDays: 10 });
    expect([s.gross, s.inss, s.irrf, s.allowance, s.allowanceThird, s.totalNet]).toEqual([4000, 368.60, 0, 1500, 500, 5631.40]);
  });
  it('errors', () => {
    const e = calcVacation({ ...base, soldDays: 12 });
    expect(e.errors.soldDays).toBe('Você pode vender no máximo 10 dias (1/3 de 30). Ajuste para 10 ou menos.');
    expect(e.gross).toBe(0);
    expect(calcVacation({ ...base, days: 3 }).errors.days).toBe('As férias precisam ter de 5 a 30 dias.');
    expect(calcVacation({ ...base, days: 25, soldDays: 10 }).errors.soldDays).toBe('Férias e dias vendidos somam mais de 30 dias.');
  });
});

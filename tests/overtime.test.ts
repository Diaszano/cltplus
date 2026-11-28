import { describe, expect, it } from 'bun:test';
import { round2 } from '../src/lib/money';
import { calcOvertime } from '../src/lib/overtime';

describe('calcOvertime', () => {
  it('calculates 50% and 100% overtime with DSR on 220h base', () => {
    const r = calcOvertime({
      salary: 4400,
      monthlyHours: 220,
      hours50: 10,
      hours100: 5,
      hoursNight: 0,
      includeDsr: true,
      businessDays: 25,
      restDays: 5,
      dependents: 0,
      year: 2026,
    });
    // hourly = 20; 50% = 30 * 10 = 300; 100% = 40 * 5 = 200; total = 500; dsr = 500/25*5 = 100
    expect(r.hourlyRate).toBe(20);
    expect(r.overtime50).toBe(300);
    expect(r.overtime100).toBe(200);
    expect(r.dsr).toBe(100);
    expect(r.gross).toBe(600);
    // 4400 + 600 = 5000 -> still exempt from IRRF in 2026!
    expect(r.irrf).toBe(0);
    expect(r.fgts).toBe(48);
    expect(r.net).toBe(round2(600 - r.inss));
  });

  it('calculates night overtime with 52m30s reduction + 20% night + 50% overtime (OJ 97 TST)', () => {
    const r = calcOvertime({
      salary: 4400,
      monthlyHours: 220,
      hours50: 0,
      hours100: 0,
      hoursNight: 7, // 7 * (60 / 52.5) = 8 reduced hours
      includeDsr: false,
      dependents: 0,
      year: 2026,
    });
    // hourly = 20; night rate = 20 * 1.2 * 1.5 = 36; 8 reduced hours * 36 = 288
    expect(r.reducedNightHours).toBe(8);
    expect(r.rateNight).toBe(36);
    expect(r.overtimeNight).toBe(288);
    expect(r.dsr).toBe(0);
    expect(r.gross).toBe(288);
  });

  it('calculates marginal IRRF when crossing the R$ 5.000 threshold', () => {
    const r = calcOvertime({
      salary: 4800,
      monthlyHours: 200,
      hours50: 20,
      hours100: 0,
      hoursNight: 0,
      includeDsr: true,
      businessDays: 25,
      restDays: 5,
      dependents: 0,
      year: 2026,
    });
    // hourly = 24; 50% = 36 * 20 = 720; dsr = 144; gross = 864 -> total = 5664 (> 5000)
    expect(r.gross).toBe(864);
    expect(r.irrf).toBeGreaterThan(0);
    expect(r.net).toBe(round2(r.gross - r.inss - r.irrf));
  });
});

import { describe, expect, test } from 'bun:test';
import { calcHourlyRate } from '../src/lib/hourly-rate';

describe('calcHourlyRate', () => {
  test('computes hourly, daily, minute, overtime, night and simulated values for 200h', () => {
    const r = calcHourlyRate({
      salary: 3225,
      monthlyHours: 200,
      hoursPerDay: 8,
      dependents: 0,
      extras: 500,
      simulatedHours: 8,
      year: 2026,
    });

    expect(r.grossHour).toBe(16.13);
    expect(r.netHour).toBe(14.75);
    expect(r.netWithExtrasHour).toBe(17.25);
    expect(r.grossDay).toBe(129);
    expect(r.netDay).toBe(117.98);
    expect(r.grossMinute).toBe(0.27);
    expect(r.overtime50).toBe(24.19);
    expect(r.overtime100).toBe(32.25);
    expect(r.nightHour).toBe(22.11);
    expect(r.simulatedGross).toBe(129);
    expect(r.simulatedNet).toBe(117.98);
  });

  test('omits netWithExtrasHour and zeroes simulated values when extras/hours are 0', () => {
    const r = calcHourlyRate({
      salary: 2200,
      monthlyHours: 220,
      hoursPerDay: 7.33,
      dependents: 0,
      year: 2026,
    });

    expect(r.grossHour).toBe(10);
    expect(r.netWithExtrasHour).toBeUndefined();
    expect(r.simulatedGross).toBe(0);
    expect(r.simulatedNet).toBe(0);
  });
});

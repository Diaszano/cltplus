import { describe, expect, test } from 'bun:test';
import { calcMonthlyHours } from '../src/lib/schedule';
import { calcNetSalary } from '../src/lib/net-salary';
import { calcVacationMonth } from '../src/lib/vacation-month';
import { allVacationDates, evaluateCustomPeriods } from '../src/lib/calendar/best-dates';
import { parseVacationMonthQuery } from '../src/lib/validation';

describe('schedule & updated calculator behaviors', () => {
  test('calcMonthlyHours computes 5x2 8h = 200h, 6x1 7:20 = 220h, 12x36 = 210h', () => {
    expect(calcMonthlyHours('5x2', 8)).toBe(200);
    expect(calcMonthlyHours('6x1', 7 + 20 / 60)).toBe(220);
    expect(calcMonthlyHours('12x36', 12)).toBe(210);
    expect(calcMonthlyHours('custom', 8, 180)).toBe(180);
  });

  test('calcNetSalary supports monthlyHours and absences in days or hours', () => {
    const byDays = calcNetSalary({
      baseSalary: 3225,
      monthlyHours: 200,
      earnings: [],
      deductions: [{ name: 'Faltas', mode: 'days', amount: 3, kind: 'absence' }],
      dependents: 0,
      year: 2026,
    });
    expect(byDays.deductions[0].value).toBe(322.5);
    expect(byDays.inssBase).toBe(2902.5);

    const byHours = calcNetSalary({
      baseSalary: 3225,
      monthlyHours: 200,
      earnings: [],
      deductions: [{ name: 'Faltas', mode: 'hours', amount: 10, kind: 'absence' }],
      dependents: 0,
      year: 2026,
    });
    expect(byHours.deductions[0].value).toBe(161.25);
  });

  test('calcVacationMonth supports calendar day of month and clamps February', () => {
    const r = calcVacationMonth({
      salary: 3225,
      start: '2026-01-05',
      days: 15,
      soldDays: 0,
      dependents: 0,
      payday: 30,
      paydayType: 'calendar',
    });
    const janSalary = r.events.find((e) => e.title === 'Salário de janeiro');
    expect(janSalary?.date).toBe('2026-02-28');
  });

  test('allVacationDates returns all valid dates sorted best-to-worst', () => {
    const dates = allVacationDates({
      year: 2027,
      totalDays: 30,
      workSaturday: false,
      carnival: false,
      city: 'bh',
    });
    expect(dates.length).toBeGreaterThan(50);
    for (let i = 1; i < dates.length; i++) {
      expect(dates[i - 1].totalOff).toBeGreaterThanOrEqual(dates[i].totalOff);
    }
  });

  test('evaluateCustomPeriods computes totalOff and extra days gained for 3 chosen periods', () => {
    const res = evaluateCustomPeriods({
      year: 2027,
      periods: [
        { id: 'p1-inicio', days: 15, start: '2027-01-04' },
        { id: 'p2-inicio', days: 10, start: '2027-05-03' },
        { id: 'p3-inicio', days: 5, start: '2027-11-08' },
      ],
      workSaturday: false,
      carnival: false,
      city: 'bh',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.plan.periods.length).toBe(3);
      expect(res.plan.totalOff).toBeGreaterThan(36);
      expect(res.plan.gain).toBeGreaterThan(0);
    }
  });

  test('evaluateCustomPeriods rejects invalid start (Thursday without Saturday work) and overlaps', () => {
    const badStart = evaluateCustomPeriods({
      year: 2027,
      periods: [{ id: 'p1-inicio', days: 15, start: '2027-07-15' }],
      workSaturday: false,
      carnival: false,
      city: 'bh',
    });
    expect(badStart.ok).toBe(false);
    if (!badStart.ok) {
      expect(badStart.fieldErrors['p1-inicio']).toBeTruthy();
    }

    const overlap = evaluateCustomPeriods({
      year: 2027,
      periods: [
        { id: 'p1-inicio', days: 15, start: '2027-01-04' },
        { id: 'p2-inicio', days: 10, start: '2027-01-11' },
      ],
      workSaturday: false,
      carnival: false,
      city: 'bh',
    });
    expect(overlap.ok).toBe(false);
    if (!overlap.ok) {
      expect(overlap.splitError).toBeTruthy();
    }
  });

  test('parseVacationMonthQuery parses inicio and sabado safely', () => {
    const valid = parseVacationMonthQuery('?inicio=2027-01-04&dias=15&sabado=1');
    expect(valid.inicio).toBe('2027-01-04');
    expect(valid.dias).toBe(15);
    expect(valid.sabado).toBe(true);

    const invalid = parseVacationMonthQuery('?inicio=not-a-date&dias=15');
    expect(invalid.inicio).toBeUndefined();
    expect(invalid.sabado).toBeUndefined();
  });
});

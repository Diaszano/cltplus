import { expect, test } from 'bun:test';
import { diffDays } from '../src/lib/calendar/dates';
import {
  bestVacationPlans,
  defaultSplit,
  isLegalSplit,
  isValidStart,
  maxSplitParts,
  offSpan,
} from '../src/lib/calendar/best-dates';

const o = { workSaturday: false, carnival: true };

test('local holiday changes the permitted vacation dates', () => {
  expect(isValidStart('2026-12-07', { ...o, city: 'bh' })).toBe(false);
  expect(isValidStart('2026-12-07', { ...o, city: 'sp' })).toBe(true);
});

test('isValidStart (art. 134 §3º)', () => {
  expect(isValidStart('2027-07-14', o)).toBe(true); // Wednesday
  expect(isValidStart('2027-07-15', o)).toBe(true); // Thursday
  expect(isValidStart('2027-07-15', { ...o, workSaturday: true })).toBe(true);
  for (const workSaturday of [true, false]) {
    const opts = { ...o, workSaturday };
    for (const day of ['2027-07-16', '2027-07-17', '2027-07-18']) {
      expect(isValidStart(day, opts)).toBe(false);
    }
    expect(isValidStart('2027-04-29', opts)).toBe(false); // Saturday is a holiday (May 1st)
  }
});

test('offSpan', () => {
  expect(offSpan('2027-02-01', 7, o)).toEqual({
    offStart: '2027-01-30',
    offEnd: '2027-02-09',
    offDays: 11,
  });
  expect(offSpan('2027-12-20', 12, o).offEnd).toBe('2028-01-02'); // crosses the year boundary with 2028-01-01
});

test('illegal fixed split returns []', () => {
  for (const split of [
    [10, 10, 10],
    [3, 27],
    [20, 20],
    [5, 5, 5, 15],
  ])
    expect(
      bestVacationPlans({ year: 2027, totalDays: 30, split, workSaturday: false, carnival: true }),
    ).toEqual([]);
});

test('bestVacationPlans', () => {
  const plans = bestVacationPlans({
    year: 2027,
    totalDays: 30,
    workSaturday: false,
    carnival: true,
  });
  expect(plans[0].totalOff).toBeGreaterThanOrEqual(39);
  for (const p of plans) {
    expect(p.periods.reduce((s, x) => s + x.days, 0)).toBe(30);
    expect(Math.max(...p.periods.map((x) => x.days))).toBeGreaterThanOrEqual(14);
    p.periods.forEach((x) => expect(isValidStart(x.start, o)).toBe(true));
    p.periods
      .slice(1)
      .forEach((x, k) => expect(diffDays(p.periods[k].offEnd, x.offStart)).toBeGreaterThan(1));
  }
  const fixed = bestVacationPlans({
    year: 2027,
    totalDays: 30,
    split: [15, 10, 5],
    workSaturday: false,
    carnival: true,
  });
  expect(fixed.length).toBe(1);
  expect(fixed[0].periods.map((x) => x.days).sort((a, b) => a - b)).toEqual([5, 10, 15]);
  const adm = bestVacationPlans({
    year: 2027,
    totalDays: 30,
    workSaturday: false,
    carnival: true,
    admissionDate: '2026-06-01',
  });
  adm.forEach((p) =>
    p.periods.forEach((x) => {
      expect(x.start >= '2027-06-01').toBe(true);
      expect(x.end <= '2028-05-31').toBe(true);
    }),
  );
});

test('isLegalSplit (art. 134 §1º)', () => {
  for (const parts of [[30], [15, 10, 5], [14, 8, 8]]) expect(isLegalSplit(30, parts)).toBe(true);
  for (const parts of [[10, 10, 10], [3, 27], [20, 20], [5, 5, 5, 15], []])
    expect(isLegalSplit(30, parts)).toBe(false);
});

test('minStart: no period starts before it (art. 135 notice)', () => {
  const plans = bestVacationPlans({
    year: 2027,
    totalDays: 30,
    workSaturday: false,
    carnival: true,
    minStart: '2027-06-01',
  });
  expect(plans.length).toBeGreaterThan(0);
  plans.forEach((p) => p.periods.forEach((x) => expect(x.start >= '2027-06-01').toBe(true)));
});

test('below 24 days: 1 or 2 periods of at least 5 days, no 14-day period required', () => {
  expect(isLegalSplit(10, [10])).toBe(true);
  expect(isLegalSplit(10, [5, 5])).toBe(true);
  expect(isLegalSplit(10, [4, 6])).toBe(false);
  for (const [total, parts] of [
    [14, [9, 5]],
    [15, [10, 5]],
    [20, [10, 10]],
    [23, [12, 11]],
  ] as const) {
    expect(isLegalSplit(total, [...parts])).toBe(true);
  }
  expect(isLegalSplit(15, [5, 5, 5])).toBe(false); // a 3rd period needs 24 days
  expect(isLegalSplit(23, [8, 8, 7])).toBe(false);

  const plans = bestVacationPlans({
    year: 2027,
    totalDays: 10,
    workSaturday: false,
    carnival: true,
  });
  expect(plans.length).toBeGreaterThan(0);
  plans.forEach((p) => {
    expect(p.periods.reduce((s, x) => s + x.days, 0)).toBe(10);
    expect(p.periods.length).toBeLessThanOrEqual(2);
    p.periods.forEach((x) => expect(x.days).toBeGreaterThanOrEqual(5));
  });

  // 20 days used to demand a 14-day period; now 10 + 10 is accepted, in both modes
  const even = bestVacationPlans({
    year: 2027,
    totalDays: 20,
    split: [10, 10],
    workSaturday: false,
    carnival: true,
  });
  expect(even.length).toBeGreaterThan(0);
  const auto = bestVacationPlans({
    year: 2027,
    totalDays: 20,
    workSaturday: false,
    carnival: true,
  });
  auto.forEach((p) => {
    expect(p.periods.reduce((s, x) => s + x.days, 0)).toBe(20);
    expect(p.periods.length).toBeLessThanOrEqual(2);
  });
});

test('from 24 days one period needs 14+ days (art. 134 §1º)', () => {
  expect(isLegalSplit(24, [14, 5, 5])).toBe(true);
  expect(isLegalSplit(24, [14, 10])).toBe(true);
  expect(isLegalSplit(24, [12, 12])).toBe(false);
  expect(isLegalSplit(24, [8, 8, 8])).toBe(false);
  expect(isLegalSplit(24, [5, 5, 5, 9])).toBe(false); // at most 3 periods
});

test('maxSplitParts: 2nd period from 10 days, 3rd from 24', () => {
  const max = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => maxSplitParts(from + i));
  expect(max(5, 9)).toEqual(Array(5).fill(1)); // each period needs 5 days
  expect(max(10, 23)).toEqual(Array(14).fill(2)); // 5 + 5
  expect(max(24, 30)).toEqual(Array(7).fill(3)); // 14 + 5 + 5
});

test('defaultSplit gives every extra period 5 days and keeps the total', () => {
  expect(defaultSplit(30, 1)).toEqual([30]);
  expect(defaultSplit(30, 2)).toEqual([25, 5]);
  expect(defaultSplit(30, 3)).toEqual([20, 5, 5]);
  for (let total = 5; total <= 30; total++) {
    for (let parts = 1; parts <= maxSplitParts(total); parts++) {
      const split = defaultSplit(total, parts);
      expect(split.reduce((sum, n) => sum + n, 0)).toBe(total);
      expect(split.every((n) => n >= 5)).toBe(true);
    }
  }
  // Every split it builds is allowed by art. 134 §1º
  for (let total = 5; total <= 30; total++)
    for (let parts = 1; parts <= maxSplitParts(total); parts++)
      expect(isLegalSplit(total, defaultSplit(total, parts))).toBe(true);
});

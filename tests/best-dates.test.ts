import { expect, test } from 'bun:test';
import { diffDays } from '../src/lib/calendar/dates';
import {
  bestVacationPlans,
  isLegalSplit,
  isValidStart,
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

test('remaining balance < 14 days (5..13) supports 1 or 2 periods >= 5', () => {
  expect(isLegalSplit(10, [10])).toBe(true);
  expect(isLegalSplit(10, [5, 5])).toBe(true);
  expect(isLegalSplit(10, [4, 6])).toBe(false);
  expect(isLegalSplit(15, [5, 5, 5])).toBe(false);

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
});

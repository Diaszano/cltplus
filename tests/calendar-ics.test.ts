import { expect, test } from 'bun:test';
import { evaluateCustomPeriods } from '../src/lib/calendar/best-dates';
import { vacationCalendar } from '../src/lib/calendar/ics';

test('exports each vacation period as an all-day event with an exclusive end', () => {
  const result = evaluateCustomPeriods({
    year: 2027,
    workSaturday: false,
    carnival: false,
    periods: [
      { id: 'a', start: '2027-07-15', days: 14 },
      { id: 'b', start: '2027-12-27', days: 5 },
    ],
  });
  if (!result.ok) throw new Error('Expected valid vacation periods');
  const lines = vacationCalendar(result.plan, new Date('2027-01-02T03:04:05Z')).split('\r\n');
  expect(lines.filter((line) => line === 'BEGIN:VEVENT')).toHaveLength(2);
  expect(lines.filter((line) => line === 'END:VEVENT')).toHaveLength(2);
  expect(lines.filter((line) => line.startsWith('DTSTART'))).toEqual([
    'DTSTART;VALUE=DATE:20270715',
    'DTSTART;VALUE=DATE:20271227',
  ]);
  expect(lines.filter((line) => line.startsWith('DTEND'))).toEqual([
    'DTEND;VALUE=DATE:20270729',
    'DTEND;VALUE=DATE:20280101',
  ]);
  expect(lines).toContain('DTSTAMP:20270102T030405Z');
});

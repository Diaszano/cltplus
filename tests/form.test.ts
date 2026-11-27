import { expect, test } from 'bun:test';
import { todayISO, uniqueName } from '../src/scripts/form';

test('uniqueName numbers repeated suggestions', () => {
  expect(uniqueName([], 'Bônus')).toBe('Bônus');
  expect(uniqueName(['Bônus'], 'Bônus')).toBe('Bônus 2');
  expect(uniqueName(['Bônus', 'Bônus 2'], 'Bônus')).toBe('Bônus 3');
});

test('todayISO uses the local date, not UTC', () => {
  // 23:30 in São Paulo is already the next day in UTC
  expect(todayISO(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  expect(todayISO(new Date(2027, 0, 5))).toBe('2027-01-05');
});

import { expect, test } from 'bun:test';
import { addDays, diffDays, weekday, daysInMonth } from '../src/lib/calendar/dates';
import { easter, holidaysBH, holidaysForCity } from '../src/lib/calendar/holidays';

test('easter', () => {
  expect(easter(2024)).toBe('2024-03-31');
  expect(easter(2026)).toBe('2026-04-05');
  expect(easter(2027)).toBe('2027-03-28');
});

test('holidaysBH', () => {
  const h = holidaysBH(2027, { carnival: true });
  expect(h.get('2027-02-08')).toBe('Carnaval');
  expect(h.get('2027-02-09')).toBe('Carnaval');
  expect(h.get('2027-03-26')).toBe('Sexta-feira Santa');
  expect(h.get('2027-05-27')).toBe('Corpus Christi');
  expect(h.get('2027-08-15')).toBe('Assunção de Nossa Senhora');
  expect(h.get('2027-11-20')).toBe('Consciência Negra');
  expect(h.get('2027-01-01')).toBe('Confraternização Universal');
  expect(holidaysBH(2027, { carnival: false }).has('2027-02-08')).toBe(false);
});

test('holidaysForCity', () => {
  const sp = holidaysForCity(2027, 'sp', { carnival: false });
  expect(sp.get('2027-01-25')).toBe('Aniversário de São Paulo');
  expect(sp.get('2027-07-09')).toBe('Revolução Constitucionalista');
  expect(sp.has('2027-08-15')).toBe(false);

  const rj = holidaysForCity(2027, 'rj', { carnival: false });
  expect(rj.get('2027-01-20')).toBe('São Sebastião');
  expect(rj.get('2027-04-23')).toBe('São Jorge');
  expect(rj.get('2027-05-27')).toBe('Corpus Christi');
  expect(rj.get('2027-02-09')).toBe('Carnaval');
  expect(rj.has('2027-02-08')).toBe(false);
  expect(holidaysForCity(2025, 'rj', { carnival: false }).has('2025-06-19')).toBe(false);
  expect(holidaysForCity(2027, 'recife', { carnival: false }).has('2027-05-27')).toBe(false);

  const nac = holidaysForCity(2027, 'nacional', { carnival: false });
  expect(nac.get('2027-05-01')).toBe('Dia do Trabalho');
  expect(nac.has('2027-01-25')).toBe(false);
  expect(nac.has('2027-08-15')).toBe(false);
  expect(nac.has('2027-05-27')).toBe(false);
  expect(
    holidaysForCity(2027, 'nacional', { carnival: false, corpusChristi: true }).get('2027-05-27'),
  ).toBe('Corpus Christi');
});

test('dates', () => {
  expect(weekday('2027-07-15')).toBe(4);
  expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
  expect(diffDays('2027-02-01', '2027-03-01')).toBe(28);
  expect(daysInMonth(2028, 2)).toBe(29);
});

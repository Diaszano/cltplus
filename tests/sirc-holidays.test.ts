import { expect, test } from 'bun:test';
import { parseSircHolidays } from '../scripts/update-sirc-holidays';

test('reads only state holidays and preserves the year and source', () => {
  const html = `<table><tr><td>AC</td><td>15/06/2026</td><td>Elevação do Acre</td><td>Feriado Civil Estadual</td></tr>
    <tr><td>AC</td><td>04/06/2026</td><td>Corpus Christi</td><td>Ponto Facultativo Estadual</td></tr>
    <tr><td>AC</td><td>15/06/2025</td><td>Antigo</td><td>Feriado Civil Estadual</td></tr></table>`;
  expect(parseSircHolidays(html)).toEqual([
    { state: 'AC', date: '2026-06-15', name: 'Elevação do Acre' },
  ]);
});

test('rejects a page without a usable state calendar', () => {
  expect(() => parseSircHolidays('<html>Serviço indisponível</html>')).toThrow();
});

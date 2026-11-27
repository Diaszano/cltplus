import { addDays } from './dates';

export function easter(year: number): string {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100;
  const d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const FIXED: [string, string][] = [
  ['01-01', 'Confraternização Universal'],
  ['04-21', 'Tiradentes'],
  ['05-01', 'Dia do Trabalho'],
  ['09-07', 'Independência do Brasil'],
  ['10-12', 'Nossa Senhora Aparecida'],
  ['11-02', 'Finados'],
  ['11-15', 'Proclamação da República'],
  ['11-20', 'Consciência Negra'],
  ['12-25', 'Natal'],
];

export function holidaysBH(year: number, o: { carnival: boolean }): Map<string, string> {
  const p = easter(year);
  const list: [string, string][] = [
    ...FIXED.map(([md, n]): [string, string] => [`${year}-${md}`, n]),
    [addDays(p, -2), 'Sexta-feira Santa'],
    [addDays(p, 60), 'Corpus Christi'],
    [`${year}-08-15`, 'Assunção de Nossa Senhora'],
    [`${year}-12-08`, 'Imaculada Conceição'],
  ];
  if (o.carnival) list.push([addDays(p, -48), 'Carnaval'], [addDays(p, -47), 'Carnaval']);
  const map = new Map<string, string>();
  for (const [d, n] of list) if (!map.has(d)) map.set(d, n);
  return map;
}

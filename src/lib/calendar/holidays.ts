import { addDays } from './dates';

export type HolidayCity =
  | 'nacional'
  | 'bh'
  | 'sp'
  | 'rj'
  | 'bsb'
  | 'curitiba'
  | 'poa'
  | 'salvador'
  | 'recife'
  | 'fortaleza'
  | 'florianopolis';

export const HOLIDAY_CITIES: { id: HolidayCity; label: string }[] = [
  { id: 'bh', label: 'Belo Horizonte (MG)' },
  { id: 'sp', label: 'São Paulo (SP)' },
  { id: 'rj', label: 'Rio de Janeiro (RJ)' },
  { id: 'bsb', label: 'Brasília (DF)' },
  { id: 'curitiba', label: 'Curitiba (PR)' },
  { id: 'poa', label: 'Porto Alegre (RS)' },
  { id: 'salvador', label: 'Salvador (BA)' },
  { id: 'recife', label: 'Recife (PE)' },
  { id: 'fortaleza', label: 'Fortaleza (CE)' },
  { id: 'florianopolis', label: 'Florianópolis (SC)' },
  { id: 'nacional', label: 'Apenas feriados nacionais' },
];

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

const CITY_FIXED: Record<HolidayCity, [string, string][]> = {
  nacional: [],
  bh: [
    ['08-15', 'Assunção de Nossa Senhora'],
    ['12-08', 'Imaculada Conceição'],
  ],
  sp: [
    ['01-25', 'Aniversário de São Paulo'],
    ['07-09', 'Revolução Constitucionalista'],
  ],
  rj: [
    ['01-20', 'São Sebastião'],
    ['04-23', 'São Jorge'],
  ],
  bsb: [
    ['04-21', 'Fundação de Brasília'],
    ['11-30', 'Dia do Evangélico'],
  ],
  curitiba: [['09-08', 'Nossa Senhora da Luz dos Pinhais']],
  poa: [
    ['02-02', 'Nossa Senhora dos Navegantes'],
    ['09-20', 'Revolução Farroupilha'],
  ],
  salvador: [
    ['06-24', 'São João'],
    ['07-02', 'Independência da Bahia'],
    ['12-08', 'Nossa Senhora da Conceição da Praia'],
  ],
  recife: [
    ['03-06', 'Data Magna de Pernambuco'],
    ['06-24', 'São João'],
    ['07-16', 'Nossa Senhora do Carmo'],
    ['12-08', 'Nossa Senhora da Conceição'],
  ],
  fortaleza: [
    ['03-19', 'São José'],
    ['03-25', 'Data Magna do Ceará'],
    ['08-15', 'Nossa Senhora da Assunção'],
  ],
  florianopolis: [['03-23', 'Aniversário de Florianópolis']],
};

export type HolidayOptions = { carnival: boolean; corpusChristi?: boolean };
export type CalendarOptions = HolidayOptions & { city?: HolidayCity };

// Corpus Christi is a federal point facultativo. These calendars recognize it locally.
const CORPUS_CHRISTI_LOCAL: Partial<Record<HolidayCity, string>> = {
  bh: 'https://sistemas.trt3.jus.br/bd-trt3/handle/11103/93201',
  sp: 'https://prefeitura.sp.gov.br/web/gestao/w/calendario_2026',
  bsb: 'https://www.sinj.df.gov.br/sinj/Norma/22324/Lei_72_06_12_1989.html',
  curitiba: 'https://servicos.curitiba.pr.gov.br/feriados-municipais-de-curitiba-2025/874',
  poa: 'https://www.tre-rs.jus.br/legislacao/normas-do-tre-rs/portarias-p-geral/portarias-tre-rs-p-2025/portaria-tre-rs-p-2526-2025',
  salvador: 'https://portal.trf1.jus.br/dspace/handle/123/412169',
  fortaleza:
    'https://www.tre-ce.jus.br/legislacao/compilada/portaria-conjunta/2026/portaria-conjunta-no-3-de-9-de-abril-de-2026',
  florianopolis:
    'https://www.trf4.jus.br/trf4/controlador.php?acao=calendario_feriados_listar&selOrgao=3',
};

// Rio de Janeiro: Leis estaduais 5.243/2008 (terça-feira de Carnaval) e 11.002/2025 (Corpus Christi).

const calendars = new Map<string, ReadonlyMap<string, string>>();

/** Returns holidays and selected company days off for the calendar. */
export function holidaysForCity(
  year: number,
  city: HolidayCity,
  o: HolidayOptions,
): ReadonlyMap<string, string> {
  const key = `${year}|${city}|${o.carnival}|${Boolean(o.corpusChristi)}`;
  const cached = calendars.get(key);
  if (cached) return cached;
  const p = easter(year);
  const list: [string, string][] = [
    ...FIXED.map(([md, n]): [string, string] => [`${year}-${md}`, n]),
    [addDays(p, -2), 'Sexta-feira Santa'],
    ...CITY_FIXED[city].map(([md, n]): [string, string] => [`${year}-${md}`, n]),
  ];
  if (CORPUS_CHRISTI_LOCAL[city] || (city === 'rj' && year >= 2026) || o.corpusChristi)
    list.push([addDays(p, 60), 'Corpus Christi']);
  if (o.carnival) list.push([addDays(p, -48), 'Carnaval']);
  if ((city === 'rj' && year >= 2009) || o.carnival) list.push([addDays(p, -47), 'Carnaval']);
  const map = new Map<string, string>();
  for (const [d, n] of list) if (!map.has(d)) map.set(d, n);
  calendars.set(key, map);
  return map;
}

export function holidayOn(iso: string, o: CalendarOptions): string | undefined {
  return holidaysForCity(Number(iso.slice(0, 4)), o.city ?? 'bh', o).get(iso);
}

export function holidaysBH(year: number, o: HolidayOptions): ReadonlyMap<string, string> {
  return holidaysForCity(year, 'bh', o);
}

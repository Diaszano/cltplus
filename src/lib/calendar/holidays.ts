import { addDays } from './dates';
import verifiedHolidays from './verified-holidays.json';
import sircStateHolidays from './sirc-state-holidays.json';
import additionalStateHolidays from './additional-state-holidays.json';

type LegacyHolidayCity =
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

export type HolidayCity = string;

const LEGACY_CITY_BY_IBGE: Record<string, LegacyHolidayCity> = {
  '3106200': 'bh',
  '3550308': 'sp',
  '3304557': 'rj',
  '5300108': 'bsb',
  '4106902': 'curitiba',
  '4314902': 'poa',
  '2927408': 'salvador',
  '2611606': 'recife',
  '2304400': 'fortaleza',
  '4205407': 'florianopolis',
};

const STATE_BY_IBGE: Record<string, string> = {
  '11': 'RO',
  '12': 'AC',
  '13': 'AM',
  '14': 'RR',
  '15': 'PA',
  '16': 'AP',
  '17': 'TO',
  '21': 'MA',
  '22': 'PI',
  '23': 'CE',
  '24': 'RN',
  '25': 'PB',
  '26': 'PE',
  '27': 'AL',
  '28': 'SE',
  '29': 'BA',
  '31': 'MG',
  '32': 'ES',
  '33': 'RJ',
  '35': 'SP',
  '41': 'PR',
  '42': 'SC',
  '43': 'RS',
  '50': 'MS',
  '51': 'MT',
  '52': 'GO',
  '53': 'DF',
};

function cityCode(city: HolidayCity): string {
  return Object.entries(LEGACY_CITY_BY_IBGE).find(([, legacy]) => legacy === city)?.[0] ?? city;
}

function stateForCity(city: HolidayCity): string | undefined {
  return STATE_BY_IBGE[cityCode(city).slice(0, 2)];
}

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

export function holidayCoverage(city: HolidayCity, year?: number): string {
  if (city === 'nacional') return 'Somente regras nacionais cadastradas.';
  if (LEGACY_CITY_BY_IBGE[city] || HOLIDAY_CITIES.some((entry) => entry.id === city))
    return 'Regras nacionais e locais cadastradas. A cobertura pode estar incompleta.';
  if (
    verifiedHolidays.some(
      (entry) =>
        entry.city === city &&
        (year === undefined || entry.holidays.some(([date]) => date.startsWith(`${year}-`))),
    )
  )
    return 'Algumas datas municipais estão cadastradas para anos específicos. Confira o calendário local.';
  if (city.startsWith('35') && (year === undefined || year >= 1997))
    return 'Regras nacionais e algumas estaduais de SP disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('33') && (year === undefined || year >= 2008))
    return 'Regras nacionais e algumas estaduais do RJ disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('23') && (year === undefined || year >= 2012))
    return 'Regras nacionais e algumas estaduais do CE disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('26') && (year === undefined || year >= 2018))
    return 'Regras nacionais e algumas estaduais de PE disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('29') && (year === undefined || year >= 1990))
    return 'Regras nacionais e algumas estaduais da BA disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('43') && (year === undefined || year >= 1995))
    return 'Regras nacionais e algumas estaduais do RS disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('42') && (year === undefined || year === 2026 || year === 2027))
    return 'Regras nacionais e algumas estaduais de SC disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('32') && (year === undefined || year >= 2020))
    return 'Regras nacionais e algumas estaduais do ES disponíveis. Feriados municipais ainda não cadastrados.';
  if (city.startsWith('17') && (year === undefined || year >= 2025))
    return 'Regras nacionais e algumas estaduais do TO disponíveis. Feriados municipais ainda não cadastrados.';
  if (
    additionalStateHolidays.some(
      (entry) =>
        entry.state === stateForCity(city) &&
        (year === undefined || entry.date.startsWith(`${year}-`)),
    )
  )
    return 'Algumas datas estaduais estão cadastradas para anos específicos. Feriados municipais ainda não cadastrados.';
  if (
    sircStateHolidays.some(
      (entry) =>
        entry.state === stateForCity(city) &&
        (year === undefined || entry.date.startsWith(`${year}-`)),
    )
  )
    return 'Algumas datas estaduais estão cadastradas para anos específicos. Feriados municipais ainda não cadastrados.';
  return 'Regras nacionais disponíveis. Feriados estaduais e municipais ainda não cadastrados.';
}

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

const CITY_FIXED: Record<LegacyHolidayCity, [string, string][]> = {
  nacional: [],
  bh: [
    ['08-15', 'Assunção de Nossa Senhora'],
    ['12-08', 'Imaculada Conceição'],
  ],
  sp: [['01-25', 'Aniversário de São Paulo']],
  rj: [['01-20', 'São Sebastião']],
  bsb: [
    ['04-21', 'Fundação de Brasília'],
    ['11-30', 'Dia do Evangélico'],
  ],
  curitiba: [['09-08', 'Nossa Senhora da Luz dos Pinhais']],
  poa: [['02-02', 'Nossa Senhora dos Navegantes']],
  salvador: [
    ['06-24', 'São João'],
    ['12-08', 'Nossa Senhora da Conceição da Praia'],
  ],
  recife: [
    ['06-24', 'São João'],
    ['07-16', 'Nossa Senhora do Carmo'],
    ['12-08', 'Nossa Senhora da Conceição'],
  ],
  fortaleza: [
    ['03-19', 'São José'],
    ['08-15', 'Nossa Senhora da Assunção'],
  ],
  florianopolis: [['03-23', 'Aniversário de Florianópolis']],
};

export type HolidayOptions = { carnival: boolean; corpusChristi?: boolean };
export type CalendarOptions = HolidayOptions & { city?: HolidayCity };

// Corpus Christi is a federal point facultativo. These calendars recognize it locally.
const CORPUS_CHRISTI_LOCAL: Partial<Record<LegacyHolidayCity, string>> = {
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

// Rio de Janeiro: state laws 5.243/2008 (Carnival Tuesday) and 11.002/2025 (Corpus Christi).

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
  const legacyCity = LEGACY_CITY_BY_IBGE[city] ?? (city as LegacyHolidayCity);
  const isRioState = legacyCity === 'rj' || city.startsWith('33');
  const p = easter(year);
  const list: [string, string][] = [
    ...FIXED.filter(
      ([md]) =>
        !(isRioState && year === 2021 && md === '04-21') && !(md === '11-20' && year < 2024),
    ).map(([md, n]): [string, string] => [`${year}-${md}`, n]),
    ...(CITY_FIXED[legacyCity] ?? []).map(([md, n]): [string, string] => [`${year}-${md}`, n]),
  ];
  if (legacyCity !== 'nacional' && Object.hasOwn(CITY_FIXED, legacyCity))
    list.push([addDays(p, -2), 'Sexta-feira Santa']);
  // Lei estadual 9.497/1997, com antecipação excepcional pela Lei 17.264/2020.
  if ((legacyCity === 'sp' || city.startsWith('35')) && year >= 1997)
    list.push([year === 2020 ? '2020-05-25' : `${year}-07-09`, 'Revolução Constitucionalista']);
  // CE: Emenda Constitucional 73/2011. PE: Lei 16.059/2017.
  if ((legacyCity === 'fortaleza' || city.startsWith('23')) && year >= 2012)
    list.push([`${year}-03-25`, 'Data Magna do Ceará']);
  if ((legacyCity === 'recife' || city.startsWith('26')) && year >= 2018)
    list.push([`${year}-03-06`, 'Data Magna de Pernambuco']);
  // BA: Constituição de 1989, art. 6º. RS: Decreto 36.180/1995.
  if ((legacyCity === 'salvador' || city.startsWith('29')) && year >= 1990)
    list.push([`${year}-07-02`, 'Independência da Bahia']);
  if ((legacyCity === 'poa' || city.startsWith('43')) && year >= 1995)
    list.push([`${year}-09-20`, 'Revolução Farroupilha']);
  // ES: Lei 11.010/2019. TO: Lei 4.509/2024.
  if (city.startsWith('32') && year >= 2020) list.push([addDays(p, 8), 'Nossa Senhora da Penha']);
  if (city.startsWith('17') && year >= 2025) list.push([`${year}-08-15`, 'Senhor do Bonfim']);
  // Leis estaduais 5.198/2008, 5.243/2008, 9.224/2021 e 11.002/2025.
  // https://www.alerj.rj.gov.br/Visualizar/Noticia/50287
  // https://alerjln1.alerj.rj.gov.br/contlei.nsf/f25edae7e64db53b032564fe005262ef/46837e4d22b01f3503258d2c0048abda
  if (isRioState && (year >= 2008 || (legacyCity === 'rj' && year >= 2002))) {
    list.push([year === 2021 ? '2021-03-30' : `${year}-04-23`, 'São Jorge']);
  }
  if (isRioState && year === 2021) {
    list.push(
      ['2021-03-26', 'Feriado estadual excepcional'],
      ['2021-03-29', 'Tiradentes'],
      ['2021-03-31', 'Feriado estadual excepcional'],
      ['2021-04-01', 'Feriado estadual excepcional'],
    );
  }
  if (CORPUS_CHRISTI_LOCAL[legacyCity] || (isRioState && year >= 2026) || o.corpusChristi)
    list.push([addDays(p, 60), 'Corpus Christi']);
  if (o.carnival) list.push([addDays(p, -48), 'Carnaval']);
  if ((isRioState && year >= 2009) || o.carnival) list.push([addDays(p, -47), 'Carnaval']);
  const code = cityCode(city);
  for (const entry of verifiedHolidays) {
    if (entry.city !== code) continue;
    for (const [date, name] of entry.holidays) {
      if (date.startsWith(`${year}-`)) list.push([date, name]);
    }
  }
  // An annual list for the dates classified as state holidays by SIRC.
  // https://www.sirc.gov.br/feriados-e-indisponibilidades-sirc/
  const state = stateForCity(city);
  // Lei estadual 18.531/2022: the state holiday moves to the following Sunday.
  if (state === 'SC' && (year === 2026 || year === 2027)) {
    list.push([year === 2026 ? '2026-08-16' : '2027-08-15', 'Data Magna de Santa Catarina']);
  }
  for (const entry of additionalStateHolidays) {
    if (
      entry.state === state &&
      entry.date.startsWith(`${year}-`) &&
      !list.some(([date]) => date === entry.date)
    )
      list.push([entry.date, entry.name]);
  }
  for (const entry of sircStateHolidays) {
    if (
      entry.state === state &&
      entry.date.startsWith(`${year}-`) &&
      !(state === 'SC' && (year === 2026 || year === 2027) && entry.date === `${year}-08-11`) &&
      !list.some(([date]) => date === entry.date)
    )
      list.push([entry.date, entry.name]);
  }
  const map = new Map<string, string>();
  for (const [d, n] of list) {
    const existing = map.get(d);
    if (!existing) map.set(d, n);
    else if (n === 'Feriado municipal') continue;
    else if (existing === 'Feriado municipal') map.set(d, n);
    else if (!existing.split(' / ').includes(n)) map.set(d, `${existing} / ${n}`);
  }
  calendars.set(key, map);
  return map;
}

export function holidayOn(iso: string, o: CalendarOptions): string | undefined {
  return holidaysForCity(Number(iso.slice(0, 4)), o.city ?? 'bh', o).get(iso);
}

export function holidaysBH(year: number, o: HolidayOptions): ReadonlyMap<string, string> {
  return holidaysForCity(year, 'bh', o);
}

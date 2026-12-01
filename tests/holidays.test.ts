import { expect, test } from 'bun:test';
import { addDays, diffDays, weekday, daysInMonth } from '../src/lib/calendar/dates';
import { easter, holidaysBH, holidaysForCity, holidayCoverage } from '../src/lib/calendar/holidays';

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

test('city codes use their state holiday without applying the capital anniversary', () => {
  const holidays = holidaysForCity(2026, '3509502', { carnival: false });
  expect(holidays.get('2026-07-09')).toBe('Revolução Constitucionalista');
  expect(holidays.has('2026-01-25')).toBe(false);
});

test('São Paulo state holiday observes its start year and 2020 anticipation', () => {
  for (const city of ['sp', '3509502']) {
    expect(holidaysForCity(1996, city, { carnival: false }).has('1996-07-09')).toBe(false);
    const year2020 = holidaysForCity(2020, city, { carnival: false });
    expect(year2020.has('2020-07-09')).toBe(false);
    expect(year2020.get('2020-05-25')).toBe('Revolução Constitucionalista');
  }
});

test('unknown municipalities do not receive unverified municipal Good Friday', () => {
  expect(holidaysForCity(2026, '3506003', { carnival: false }).has('2026-04-03')).toBe(false);
  expect(holidaysForCity(2026, 'nacional', { carnival: false }).has('2026-04-03')).toBe(false);
  expect(holidaysForCity(2026, 'bh', { carnival: false }).has('2026-04-03')).toBe(true);
});

test('Rio de Janeiro state holidays apply outside the capital with historical dates', () => {
  const interior = '3301702';
  const holidays = holidaysForCity(2027, interior, { carnival: false });
  expect(holidays.get('2027-04-23')).toBe('São Jorge');
  expect(holidays.get('2027-02-09')).toBe('Carnaval');
  expect(holidays.get('2027-05-27')).toBe('Corpus Christi');
  expect(holidays.has('2027-01-20')).toBe(false);
  expect(holidaysForCity(2025, interior, { carnival: false }).has('2025-06-19')).toBe(false);
  expect(holidaysForCity(2007, interior, { carnival: false }).has('2007-04-23')).toBe(false);
  const pandemic = holidaysForCity(2021, interior, { carnival: false });
  expect(pandemic.get('2021-03-30')).toBe('São Jorge');
  expect(pandemic.get('2021-03-29')).toBe('Tiradentes');
  expect(pandemic.has('2021-04-23')).toBe(false);
  expect(pandemic.has('2021-04-21')).toBe(false);
  expect(pandemic.has('2021-03-26')).toBe(true);
  expect(pandemic.has('2021-03-31')).toBe(true);
  expect(pandemic.has('2021-04-01')).toBe(true);
});

test('coverage describes available city and state rules without claiming completeness', () => {
  expect(holidayCoverage('3500600')).toBe(
    'Regras nacionais e algumas estaduais de SP disponíveis. Feriados municipais ainda não cadastrados.',
  );
  expect(holidayCoverage('3301702')).toBe(
    'Regras nacionais e algumas estaduais do RJ disponíveis. Feriados municipais ainda não cadastrados.',
  );
  expect(holidayCoverage('3106200')).toBe(
    'Regras nacionais e locais cadastradas. A cobertura pode estar incompleta.',
  );
  expect(holidayCoverage('nacional')).toBe('Somente regras nacionais cadastradas.');
  expect(holidayCoverage('1200013', 2028)).toBe(
    'Regras nacionais disponíveis. Feriados estaduais e municipais ainda não cadastrados.',
  );
});

test('state holidays in Ceará and Pernambuco extend to other municipalities after enactment', () => {
  expect(holidaysForCity(2027, '2307304', { carnival: false }).get('2027-03-25')).toBe(
    'Data Magna do Ceará',
  );
  expect(holidaysForCity(2011, '2307304', { carnival: false }).has('2011-03-25')).toBe(false);
  expect(holidaysForCity(2027, '2604106', { carnival: false }).get('2027-03-06')).toBe(
    'Data Magna de Pernambuco',
  );
  expect(holidaysForCity(2017, '2604106', { carnival: false }).has('2017-03-06')).toBe(false);
});

test('Bahia and Rio Grande do Sul state holidays apply across municipalities', () => {
  expect(holidaysForCity(2027, '2910800', { carnival: false }).get('2027-07-02')).toBe(
    'Independência da Bahia',
  );
  expect(holidaysForCity(2027, '4305108', { carnival: false }).get('2027-09-20')).toBe(
    'Revolução Farroupilha',
  );
  expect(holidaysForCity(1994, '4305108', { carnival: false }).has('1994-09-20')).toBe(false);
  expect(holidaysForCity(1995, '4305108', { carnival: false }).has('1995-09-20')).toBe(true);
});

test('the national holiday of 20 November starts in 2024', () => {
  expect(holidaysForCity(2023, 'nacional', { carnival: false }).has('2023-11-20')).toBe(false);
  expect(holidaysForCity(2024, 'nacional', { carnival: false }).has('2024-11-20')).toBe(true);
});

test('keeps both names when national and local holidays fall on the same day', () => {
  expect(holidaysForCity(2027, 'bsb', { carnival: false }).get('2027-04-21')).toContain(
    'Tiradentes',
  );
  expect(holidaysForCity(2027, 'bsb', { carnival: false }).get('2027-04-21')).toContain(
    'Fundação de Brasília',
  );
});

test('Campinas applies verified 2026 and 2027 municipal holidays without projecting them to other years', () => {
  const y2026 = holidaysForCity(2026, '3509502', { carnival: false });
  expect(y2026.get('2026-04-03')).toContain('Sexta-feira Santa');
  expect(y2026.get('2026-06-04')).toContain('Corpus Christi');
  expect(y2026.get('2026-08-12')).toContain('Dia do Evangélico');
  expect(y2026.get('2026-12-08')).toContain('Nossa Senhora da Conceição');
  const y2027 = holidaysForCity(2027, '3509502', { carnival: false });
  expect(y2027.get('2027-03-26')).toContain('Sexta-feira Santa');
  expect(y2027.get('2027-05-27')).toContain('Corpus Christi');
  expect(y2027.get('2027-08-12')).toContain('Dia do Evangélico');
  expect(y2027.get('2027-12-08')).toContain('Nossa Senhora da Conceição');
  expect(holidaysForCity(2028, '3509502', { carnival: false }).has('2028-08-12')).toBe(false);
});

test('municipal holidays from the 2027 official Campinas, Piracicaba and Limeira calendar', () => {
  const piracicaba = holidaysForCity(2027, '3538709', { carnival: false });
  expect(piracicaba.get('2027-06-13')).toBe('Santo Antônio');
  expect(piracicaba.get('2027-03-26')).toBe('Sexta-feira Santa');
  const limeira = holidaysForCity(2027, '3526902', { carnival: false });
  expect(limeira.get('2027-09-15')).toBe('Nossa Senhora das Dores');
  expect(limeira.get('2027-05-27')).toBe('Corpus Christi');
  expect(holidaysForCity(2028, '3526902', { carnival: false }).has('2028-09-15')).toBe(false);
});

test('uses the SIRC state calendar for the published year and does not extrapolate', () => {
  expect(holidaysForCity(2026, '1200401', { carnival: false }).get('2026-06-15')).toBe(
    'ELEVAÇÃO DO ACRE À CATEGORIA DE ESTADO',
  );
  expect(holidaysForCity(2028, '1200401', { carnival: false }).has('2028-06-15')).toBe(false);
});

test('Limeira and Piracicaba apply their 2026 municipal holidays', () => {
  const limeira = holidaysForCity(2026, '3526902', { carnival: false });
  expect(limeira.get('2026-09-15')).toContain('Nossa Senhora das Dores');
  expect(limeira.get('2026-06-04')).toBe('Corpus Christi');
  const piracicaba = holidaysForCity(2026, '3538709', { carnival: false });
  expect(piracicaba.get('2026-06-13')).toBe('Santo Antônio');
  expect(piracicaba.get('2026-12-08')).toBe('Imaculada Conceição');
});

test('uses the updated TRT calendar for 2026 local holidays but excludes court closures', () => {
  const almenara = holidaysForCity(2026, '3101706', { carnival: false });
  expect(almenara.has('2026-01-12')).toBe(true);
  expect(almenara.has('2026-01-13')).toBe(false);
  expect(almenara.has('2026-06-05')).toBe(false);
  const aimores = holidaysForCity(2026, '3101102', { carnival: false });
  expect(aimores.has('2026-09-21')).toBe(true);
  expect(aimores.has('2026-09-18')).toBe(false);
});

test('uses the TRT municipal calendar for 2027 with year-specific dates', () => {
  const almenara = holidaysForCity(2027, '3101706', { carnival: false });
  expect(almenara.has('2027-01-13')).toBe(true);
  expect(almenara.has('2027-05-27')).toBe(true);
  expect(almenara.has('2027-01-12')).toBe(false);
  expect(holidaysForCity(2028, '3101706', { carnival: false }).has('2028-01-13')).toBe(false);
});

test('uses the TRT-15 municipal list only in its published year', () => {
  const amparo = holidaysForCity(2026, '3501905', { carnival: false });
  expect(amparo.has('2026-04-08')).toBe(true);
  expect(amparo.has('2026-09-08')).toBe(true);
  expect(holidaysForCity(2028, '3501905', { carnival: false }).has('2028-04-08')).toBe(false);
});

test('Santa Catarina transfers the 2026 and 2027 state holiday to Sunday', () => {
  const joinville2026 = holidaysForCity(2026, '4209102', { carnival: false });
  expect(joinville2026.has('2026-08-11')).toBe(false);
  expect(joinville2026.get('2026-08-16')).toBe('Data Magna de Santa Catarina');
  const joinville2027 = holidaysForCity(2027, '4209102', { carnival: false });
  expect(joinville2027.has('2027-08-11')).toBe(false);
  expect(joinville2027.get('2027-08-15')).toBe('Data Magna de Santa Catarina');
});

test('Espírito Santo and Tocantins state laws apply in 2027', () => {
  expect(holidaysForCity(2027, '3205309', { carnival: false }).get('2027-04-05')).toBe(
    'Nossa Senhora da Penha',
  );
  expect(holidaysForCity(2027, '1721000', { carnival: false }).get('2027-08-15')).toBe(
    'Senhor do Bonfim',
  );
  expect(holidaysForCity(2024, '1721000', { carnival: false }).has('2024-08-15')).toBe(false);
});

test('TJSP municipal dates apply in 2027 while partial-day holidays are excluded', () => {
  const bauru = holidaysForCity(2027, '3506003', { carnival: false });
  expect(bauru.get('2027-03-26')).toBe('Sexta-feira Santa');
  expect(bauru.get('2027-05-27')).toBe('Corpus Christi');
  expect(bauru.get('2027-08-01')).toBe('Feriado municipal');
  const andradina = holidaysForCity(2027, '3502101', { carnival: false });
  expect(andradina.has('2027-08-06')).toBe(false);
});

test('TRT-12 calendar follows the corrected Xanxerê date for 2026', () => {
  const xanxere = holidaysForCity(2026, '4219507', { carnival: false });
  expect(xanxere.has('2026-03-06')).toBe(true);
  expect(xanxere.has('2026-02-27')).toBe(false);
});

test('TRT-12 lists Corpus Christi as a 2026 municipal holiday in its seat cities', () => {
  const xanxere = holidaysForCity(2026, '4219507', { carnival: false });
  expect(xanxere.get('2026-06-04')).toBe('Corpus Christi');
  expect(holidaysForCity(2027, '4219507', { carnival: false }).has('2027-05-27')).toBe(false);
});

test('annual state records apply only to their published year', () => {
  expect(holidaysForCity(2027, '1200401', { carnival: false }).get('2027-06-15')).toBe(
    'Elevação do Acre a estado',
  );
  expect(holidaysForCity(2028, '1200401', { carnival: false }).has('2028-06-15')).toBe(false);
});

test('uses Amazonas electoral municipal holidays without importing optional days', () => {
  const holidays = holidaysForCity(2026, '1300029', { carnival: false });
  expect(holidays.get('2026-08-15')).toContain('São Joaquim');
  expect(holidays.has('2026-12-10')).toBe(false);
  expect(holidaysForCity(2027, '1300029', { carnival: false }).has('2027-08-15')).toBe(false);
});

test('uses Goiás municipal records without assigning another city or district holidays', () => {
  const rialma = holidaysForCity(2026, '5218607', { carnival: false });
  expect(rialma.get('2026-07-16')).toContain('Rialma');
  expect(rialma.has('2026-09-04')).toBe(false);
  const piranhas = holidaysForCity(2026, '5217203', { carnival: false });
  expect(piranhas.has('2026-10-13')).toBe(false);
});

test('uses the amended TJMG calendar for 2026 municipal holidays', () => {
  const extrema = holidaysForCity(2026, '3125101', { carnival: false });
  expect(extrema.get('2026-09-18')).toContain('Aniversário');
  expect(extrema.get('2026-04-03')).toContain('Paixão');
  expect(holidaysForCity(2027, '3125101', { carnival: false }).has('2027-09-18')).toBe(false);
});

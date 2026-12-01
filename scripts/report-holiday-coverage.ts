import { holidayCoverage } from '../src/lib/calendar/holidays';
import municipalities from '../src/lib/calendar/municipalities.json';
import verified from '../src/lib/calendar/verified-holidays.json';
import sirc from '../src/lib/calendar/sirc-state-holidays.json';
import additionalStateHolidays from '../src/lib/calendar/additional-state-holidays.json';

const stateSources: Record<string, { since: number; until?: number; url: string }> = {
  SP: {
    since: 1997,
    url: 'https://www.al.sp.gov.br/repositorio/legislacao/lei/1997/lei-9497-05.03.1997.html',
  },
  RJ: {
    since: 2008,
    url: 'https://www3.alerj.rj.gov.br/lotus_notes/default.asp?id=53&url=L0NPTlRMRUkuTlNGL2U5NTg5YjlhYWJkOWNhYzgwMzI1NjRmZTAwNjVhYmI0LzFiYWY5MGNhMTI1ZmY5NmY4MzI1NzQwYTAwNzc2NjAwP09wZW5Eb2N1bWVudA%3D%3D',
  },
  CE: { since: 2012, url: 'https://www2.al.ce.gov.br/legislativo/tramit2011/ec73.htm' },
  PE: {
    since: 2018,
    url: 'https://www.alepe.pe.gov.br/Flip/pubs/diario-oficial-2017-06-09/flip.pdf',
  },
  BA: {
    since: 1990,
    url: 'https://al.ba.gov.br/fserver/%3AimagensAlbanet%3Aupload%3AConstituicao_2018_EC_251.pdf',
  },
  RS: {
    since: 1995,
    url: 'https://admin.cultura.rs.gov.br/upload/arquivos/202204/12095541-decreto-36-180.pdf',
  },
  SC: { since: 2026, until: 2027, url: 'https://leis.alesc.sc.gov.br/ato-normativo/21721' },
  ES: {
    since: 2020,
    url: 'https://www3.al.es.gov.br/Arquivo/Documents/legislacao/html/LEI110102019.html',
  },
  TO: { since: 2025, url: 'https://www.al.to.leg.br/arquivos/lei_4509-2024_71668.PDF' },
};

export function holidayCoverageReport(year: number) {
  if (!Number.isInteger(year) || year < 1900 || year > 9999) {
    throw new Error('Informe um ano inteiro entre 1900 e 9999.');
  }
  return municipalities.map((municipality) => ({
    ...municipality,
    year,
    status: 'parcial' as const,
    coverage: holidayCoverage(municipality.id, year),
    sources: [
      ...additionalStateHolidays
        .filter((entry) => entry.state === municipality.state && entry.date.startsWith(`${year}-`))
        .map((entry) => entry.source),
      ...verified
        .filter(
          (entry) =>
            entry.city === municipality.id &&
            entry.holidays.some(([date]) => date.startsWith(`${year}-`)),
        )
        .map((entry) => entry.source),
      ...(stateSources[municipality.state] &&
      year >= stateSources[municipality.state].since &&
      (stateSources[municipality.state].until === undefined ||
        year <= stateSources[municipality.state].until!)
        ? [stateSources[municipality.state].url]
        : []),
      ...(sirc.some(
        (entry) => entry.state === municipality.state && entry.date.startsWith(`${year}-`),
      )
        ? ['https://www.sirc.gov.br/feriados-e-indisponibilidades-sirc/']
        : []),
    ],
  }));
}

if (import.meta.main) {
  const year = Number(process.argv[2]);
  console.log(JSON.stringify(holidayCoverageReport(year), null, 2));
}

import { readFile, rename, writeFile } from 'node:fs/promises';

const SOURCE = 'https://www.sirc.gov.br/feriados-e-indisponibilidades-sirc/';
const STATES = new Set([
  'AC',
  'AL',
  'AM',
  'AP',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MG',
  'MS',
  'MT',
  'PA',
  'PB',
  'PE',
  'PI',
  'PR',
  'RJ',
  'RN',
  'RO',
  'RR',
  'RS',
  'SC',
  'SE',
  'SP',
  'TO',
]);

type StateHoliday = { state: string; date: string; name: string };

export function parseSircHolidays(html: string): StateHoliday[] {
  const entries: StateHoliday[] = [];
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) =>
      cell[1]
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .trim(),
    );
    if (
      cells.length !== 4 ||
      !STATES.has(cells[0]) ||
      !/^Feriado (Civil|Religioso) Estadual$/i.test(cells[3])
    )
      continue;
    const date = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(cells[1]);
    if (!date || Number(date[3]) < 2026) continue;
    const iso = `${date[3]}-${date[2]}-${date[1]}`;
    const parsed = new Date(`${iso}T00:00:00Z`);
    if (
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== iso ||
      !cells[2]
    ) {
      throw new Error(`Feriado estadual inválido: ${cells.join(' | ')}`);
    }
    entries.push({ state: cells[0], date: iso, name: cells[2] });
  }
  if (!entries.length) throw new Error('Nenhum feriado estadual reconhecido na página SIRC.');
  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.state.localeCompare(b.state));
}

if (import.meta.main) {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`SIRC respondeu HTTP ${response.status}`);
  const incoming = parseSircHolidays(await response.text());
  const years = new Set(incoming.map((entry) => entry.date.slice(0, 4)));
  for (const year of years) {
    const states = new Set(
      incoming.filter((entry) => entry.date.startsWith(year)).map((entry) => entry.state),
    );
    if (states.size < 20)
      throw new Error(`Tabela estadual incompleta para ${year}: ${states.size} UFs.`);
  }
  const path = new URL('../src/lib/calendar/sirc-state-holidays.json', import.meta.url);
  const previous: StateHoliday[] = JSON.parse(await readFile(path, 'utf8'));
  const preserved = previous.filter((entry) => !years.has(entry.date.slice(0, 4)));
  const next = [...preserved, ...incoming].sort(
    (a, b) => a.date.localeCompare(b.date) || a.state.localeCompare(b.state),
  );
  const temporary = new URL('../src/lib/calendar/sirc-state-holidays.json.tmp', import.meta.url);
  await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`);
  await rename(temporary, path);
  console.log(`SIRC: ${incoming.length} feriados estaduais em ${[...years].join(', ')}.`);
}

import verified from '../src/lib/calendar/verified-holidays.json';
import municipalities from '../src/lib/calendar/municipalities.json';

type Entry = { city: string; source: string; holidays: string[][] };

export function validateVerifiedHolidays(entries: Entry[], cityIds: Set<string>): void {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!cityIds.has(entry.city)) throw new Error(`Município desconhecido: ${entry.city}`);
    let source: URL;
    try {
      source = new URL(entry.source);
    } catch {
      throw new Error(`Fonte inválida para ${entry.city}`);
    }
    if (source.protocol !== 'https:') throw new Error(`Fonte não usa HTTPS: ${entry.city}`);
    if (!entry.holidays.length) throw new Error(`Sem datas para ${entry.city}`);
    for (const [date, name] of entry.holidays) {
      const parsed = new Date(`${date}T00:00:00Z`);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date ||
        !name?.trim()
      ) {
        throw new Error(`Data ou nome inválido para ${entry.city}: ${date}`);
      }
      const key = `${entry.city}|${date}|${name.trim().toLowerCase()}`;
      if (seen.has(key)) throw new Error(`Registro duplicado: ${key}`);
      seen.add(key);
    }
  }
}

if (import.meta.main) {
  validateVerifiedHolidays(verified, new Set(municipalities.map((city) => city.id)));
  console.log('Feriados municipais verificados: dados válidos.');
}

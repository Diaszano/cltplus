import type { Plan } from './best-dates';
import { addDays } from './dates';

export function vacationCalendar(plan: Plan, now = new Date()): string {
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CLT Plus//Férias//PT-BR'];
  for (const p of plan.periods) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:ferias-${p.start}-${p.end}@cltplus`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${p.start.replaceAll('-', '')}`,
      `DTEND;VALUE=DATE:${addDays(p.end, 1).replaceAll('-', '')}`,
      'SUMMARY:Férias',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

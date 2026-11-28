export type ScheduleKind = '5x2' | '6x1' | '12x36' | 'custom';

/** Calculates monthly divisor hours from work schedule and daily hours. */
export function calcMonthlyHours(
  schedule: ScheduleKind,
  hoursPerDay: number,
  customMonthly = 200,
): number {
  if (schedule === '12x36') return 210;
  if (schedule === 'custom') return Math.max(1, Math.round(customMonthly));
  const daysPerWeek = schedule === '6x1' ? 6 : 5;
  return Math.max(1, Math.round(daysPerWeek * hoursPerDay * 5));
}

/** Returns weekly hours for display (e.g. 40h/sem). */
export function calcWeeklyHours(schedule: ScheduleKind, hoursPerDay: number): number | null {
  if (schedule === '12x36') return 36;
  if (schedule === 'custom') return null;
  const daysPerWeek = schedule === '6x1' ? 6 : 5;
  return Number((daysPerWeek * hoursPerDay).toFixed(1));
}

export function formatScheduleSummary(
  schedule: ScheduleKind,
  hoursPerDay: number,
  monthlyHours: number,
): string {
  const weekly = calcWeeklyHours(schedule, hoursPerDay);
  if (weekly === null) return `Divisor mensal informado: ${monthlyHours}h/mês.`;
  const wStr = Number.isInteger(weekly) ? String(weekly) : weekly.toString().replace('.', ',');
  return `Equivale a ${wStr}h/semana (divisor ${monthlyHours}h/mês).`;
}

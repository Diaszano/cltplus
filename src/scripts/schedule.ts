import { parseHours } from '../lib/money';
import { calcMonthlyHours, formatScheduleSummary, type ScheduleKind } from '../lib/schedule';

export function initScheduleField(onChange: () => void): {
  getMonthlyHoursRaw: () => string;
  getMonthlyHoursNumber: () => number;
} {
  const scheduleEl = document.getElementById('escala') as HTMLSelectElement;
  const hoursDayEl = document.getElementById('horas-dia') as HTMLInputElement;
  const hoursDayWrap = document.getElementById('horas-dia-wrap') as HTMLElement;
  const jornadaEl = document.getElementById('jornada') as HTMLInputElement;
  const jornadaWrap = document.getElementById('jornada-wrap') as HTMLElement;
  const summaryEl = document.getElementById('escala-resumo') as HTMLElement;

  let prevSchedule = scheduleEl.value as ScheduleKind;

  const sync = () => {
    const kind = scheduleEl.value as ScheduleKind;
    if (kind !== prevSchedule) {
      if (
        kind === '6x1' &&
        (hoursDayEl.value.trim() === '8' || hoursDayEl.value.trim() === '8,0')
      ) {
        hoursDayEl.value = '7:20';
      } else if (kind === '5x2' && hoursDayEl.value.trim() === '7:20') {
        hoursDayEl.value = '8';
      }
      prevSchedule = kind;
    }

    hoursDayWrap.hidden = kind === '12x36' || kind === 'custom';
    jornadaWrap.hidden = kind !== 'custom';

    const parsedDay = parseHours(hoursDayEl.value);
    const hoursPerDay = parsedDay !== null && parsedDay > 0 ? parsedDay : 8;
    const customMonthly = Number(jornadaEl.value.replace(/\D/g, '')) || 200;

    if (kind !== 'custom') {
      const computed = calcMonthlyHours(kind, hoursPerDay, customMonthly);
      jornadaEl.value = String(computed);
      summaryEl.textContent = formatScheduleSummary(kind, hoursPerDay, computed);
    } else {
      summaryEl.textContent = formatScheduleSummary(kind, hoursPerDay, customMonthly);
    }
  };

  scheduleEl.addEventListener('change', () => {
    sync();
    onChange();
  });
  hoursDayEl.addEventListener('input', () => {
    sync();
    onChange();
  });
  jornadaEl.addEventListener('input', () => {
    sync();
    onChange();
  });

  sync();

  return {
    getMonthlyHoursRaw: () => jornadaEl.value,
    getMonthlyHoursNumber: () => Math.max(1, Number(jornadaEl.value.replace(/\D/g, '')) || 200),
  };
}

import { bestVacationPlans, isLegalSplit, isRestDay, type Plan } from '../lib/calendar/best-dates';
import { holidaysBH } from '../lib/calendar/holidays';
import { addDays, MONTHS, weekday } from '../lib/calendar/dates';
import { parseBRL } from '../lib/money';
import { formatField, setFieldError, syncErrors, todayISO } from './form';

const form = document.getElementById('best-form') as HTMLFormElement;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const [days, p1, p2, p3, carnival, saturday, admission, custom, year0, year1] =
  ['dias', 'p1', 'p2', 'p3', 'carnaval', 'sabado', 'admissao', 'divisao-custom', 'ano-0', 'ano-1'].map((id) => $<HTMLInputElement>(id));
const touched = new Set<string>();
let shown = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;

const MSG_DAYS = 'As férias precisam ter de 5 a 30 dias.';
const MSG_INT = 'Informe um número inteiro de dias.';
const MSG_MIN = 'Informe pelo menos 5 dias ou deixe vazio.';
const MSG_ADMISSION = 'Informe uma data de admissão válida.';
const MSG_NONE = 'Não há datas possíveis com esses dados. Confira a data de admissão.';
const EMPTY = 'Preencha os dados para ver as melhores datas.';

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  return e;
};
const gainText = (gain: number, suffix: string) => `+${Math.max(gain, 0)} ${suffix}`;

// Years from the LOCAL date; after October the next year is the default.
const now = new Date();
const thisYear = now.getFullYear();
[year0, year1].forEach((r, k) => { r.value = String(thisYear + k); r.nextElementSibling!.textContent = r.value; });
(now.getMonth() >= 10 ? year1 : year0).checked = true;

/** Integer from the input, or null (and an error) when not a whole number. Empty → `empty`. */
function int(input: HTMLInputElement, msg: string, errors: Map<string, string>, empty: number | null = null): number | null {
  const v = input.value.trim() === '' ? empty : parseBRL(input.value);
  if (v === null || !Number.isInteger(v)) { errors.set(input.id, msg); return null; }
  return v;
}

function renderCalendar(plan: Plan, opts: { workSaturday: boolean; carnival: boolean }) {
  const p = plan.periods[0];
  const cal = $('best-cal');
  cal.querySelector('[data-cal-title]')!.textContent =
    `${MONTHS[+p.offStart.slice(5, 7) - 1].replace(/^./, (c) => c.toUpperCase())} ${p.offStart.slice(0, 4)} · 1º período`;
  const first = addDays(p.offStart, -weekday(p.offStart));
  const last = addDays(p.offEnd, 6 - weekday(p.offEnd));
  const cells: HTMLElement[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const name = `${+d.slice(8, 10)} de ${MONTHS[+d.slice(5, 7) - 1]}`;
    const inOff = d >= p.offStart && d <= p.offEnd;
    const holiday = holidaysBH(+d.slice(0, 4), { carnival: opts.carnival }).get(d);
    const num = mk('span', '', String(+d.slice(8, 10)));
    num.setAttribute('aria-hidden', 'true');
    let cls = '', label = name;
    if (d >= p.start && d <= p.end) { cls = 'is-vac'; label = `${name}, férias`; }
    else if (inOff && holiday) { cls = 'is-hol'; label = `${name}, ${holiday}, folga`; }
    else if (inOff && isRestDay(d, opts)) { cls = 'is-wkd'; label = `${name}, fim de semana, folga`; }
    // a .vh span (not aria-label on a plain li) so VoiceOver reads the full label
    const li = mk('li', cls);
    li.append(num, mk('span', 'vh', label));
    cells.push(li);
  }
  cal.querySelector('[data-cal-days]')!.replaceChildren(...cells);
}

function renderPlans(year: number, plans: Plan[] | null, message: string, opts: { workSaturday: boolean; carnival: boolean }) {
  const title = `Melhores opções para ${year}`;
  // aria-live: only announce when the year actually changes
  if ($('results-title').textContent !== title) $('results-title').textContent = title;
  const best = plans?.[0];
  $('best-empty').hidden = !!best;
  $('best-empty').textContent = best ? '' : message;
  $('best-body').hidden = !best;
  if (!best) { $('options').replaceChildren(); return; }

  const gain = $('best-gain');
  gain.textContent = gainText(best.gain, 'dias de folga');
  gain.classList.toggle('is-zero', best.gain <= 0);
  $('best-total').textContent = `${best.totalOff} dias de folga`;
  const used = best.periods.reduce((s, x) => s + x.days, 0);
  $('best-sub').textContent = used < 14
    ? `usando ${used} dias de férias (saldo restante — exige outro período de 14+ dias no mesmo ciclo), em ${plural(best.periods.length, 'período', 'períodos')}`
    : `usando ${used} dias de férias, em ${plural(best.periods.length, 'período', 'períodos')}`;
  $('best-periods').replaceChildren(...best.periods.map((p) => {
    const li = mk('li', 'period');
    const row = mk('div', 'period__row');
    row.append(mk('span', 'period__dates', `${dm(p.start)} a ${dm(p.end)}`), mk('span', 'period__days', `${p.days} dias de férias`));
    li.append(row, mk('span', 'period__off', `${p.offDays} dias de folga${p.reason ? ` · ${p.reason}` : ''}`));
    return li;
  }));
  renderCalendar(best, opts);

  $('options').replaceChildren(...plans!.slice(1).map((plan, k) => {
    const li = mk('li', 'card option');
    const left = mk('div', 'option__main');
    left.append(
      mk('span', 'option__title', `Opção ${k + 2} · ${plural(plan.periods.length, 'período', 'períodos')}`),
      mk('span', 'option__sub', plan.periods.length === 1 ? 'Mais simples de pedir ao RH'
        : `${plan.periods.map((p) => `${dm(p.start)} a ${dm(p.end)}`).join(' · ')} (${plan.periods.map((p) => p.days).join(' + ')} dias de férias)`),
    );
    const right = mk('div', 'option__side');
    right.append(mk('span', 'option__total', `${plan.totalOff} dias`), mk('span', plan.gain > 0 ? 'option__gain' : 'option__gain is-zero', gainText(plan.gain, 'de folga')));
    li.append(left, right);
    return li;
  }));
}

function update() {
  const isCustom = custom.checked;
  $('split').hidden = !isCustom;
  const year = Number((year1.checked ? year1 : year0).value);
  const opts = { workSaturday: saturday.checked, carnival: carnival.checked };
  const errors = new Map<string, string>();
  const total = int(days, MSG_DAYS, errors);
  if (total !== null && (total < 5 || total > 30)) errors.set(days.id, MSG_DAYS);
  const split = isCustom ? [int(p1, MSG_INT, errors), int(p2, MSG_INT, errors, 0), int(p3, MSG_INT, errors, 0)] : undefined;
  [p1, p2].forEach((inp, k) => { if (split?.[k] === 0 && inp.value.trim() !== '') errors.set(inp.id, MSG_MIN); });
  if (admission.value) {
    const admYear = Number(admission.value.slice(0, 4));
    if (!Number.isInteger(admYear) || admYear < 1950 || admYear > thisYear + 1) {
      errors.set(admission.id, MSG_ADMISSION);
    }
  }

  let plans: Plan[] | null = null;
  let splitError: string | null = null;
  if (!errors.size) {
    const parts = split?.filter((n) => n !== 0) as number[] | undefined;
    const t0 = performance.now();
    // art. 135: vacations are announced 30 days ahead, so nothing before today + 30
    plans = bestVacationPlans({ year, totalDays: total!, split: parts, workSaturday: opts.workSaturday, carnival: opts.carnival, admissionDate: admission.value || undefined, minStart: addDays(todayISO(), 30) });
    const ms = performance.now() - t0;
    if (import.meta.env.DEV && ms > 200) console.debug(`bestVacationPlans took ${ms.toFixed(0)} ms`);
    // [] with a legal split means the admission window rules the year out, not a bad split
    if (parts && !plans.length && !isLegalSplit(total!, parts))
      splitError = total! < 14
        ? `Divisão inválida: para saldo menor que 14 dias, use até 2 períodos de pelo menos 5 dias, somando ${total} dias.`
        : `Divisão inválida: até 3 períodos, um com pelo menos 14 dias, os outros com pelo menos 5, somando ${total} dias.`;
  }
  renderPlans(year, splitError ? null : plans, plans ? (splitError ?? MSG_NONE) : EMPTY, opts);
  setFieldError('split', splitError);

  shown = syncErrors(errors, touched, shown);
}

// the split message describes each period input too
[p1, p2, p3].forEach((i) => i.setAttribute('aria-describedby', `${i.id}-msg split-msg`));

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', (e) => {
  clearTimeout(timer);
  // switches and segmented options apply at once; typing waits for a pause
  if ((e.target as HTMLInputElement).matches('input[type=text]')) timer = setTimeout(update, 250);
  else update();
});
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text]') || t === admission) {
    if (t.matches('input[type=text]')) formatField(t);
    touched.add(t.id);
    clearTimeout(timer);
    update();
  }
});
form.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.matches('input[type=text]')) { formatField(t); touched.add(t.id); clearTimeout(timer); update(); }
});
admission.addEventListener('change', () => { touched.add(admission.id); clearTimeout(timer); update(); });
update();

import { calcVacationMonth } from '../lib/vacation-month';
import { calcVacation } from '../lib/vacation';
import { formatBRL, parseBRL } from '../lib/money';
import { addDays, weekday } from '../lib/calendar/dates';
import { holidaysBH } from '../lib/calendar/holidays';
import { isValidStart } from '../lib/calendar/best-dates';
import { setFieldError, updateTableNote } from './form';

const form = document.getElementById('month-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [salary, start, days, sold, payday, adv, advAmount, advDay] =
  ['salario', 'inicio', 'dias', 'vendidos', 'pagamento', 'adiantamento', 'adv-valor', 'adv-dia'].map(el);
const touched = new Set<string>();
let shown = new Set<string>();

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const NO_START = { workSaturday: false, carnival: false };
const MSG_SALARY = 'Informe o salário bruto para calcular.';
const MSG_AMOUNT = 'Informe um valor válido, como 150,00.';
const MSG_INT = 'Informe um número inteiro de dias.';
const MSG_START = 'Informe a data de início das férias.';
const MSG_PAYDAY = 'Informe um número de 1 a 10.';
const MSG_ADVDAY = 'Informe um dia de 1 a 28.';
const EMPTY = 'Preencha os dados para ver o que cai na conta.';

const isoOf = (d: Date) => d.toISOString().slice(0, 10);
const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function defaultStart(): string {
  const today = isoOf(new Date());
  if (today < '2027-07-13') return '2027-07-13';
  let d = addDays(today, 30);
  while (weekday(d) !== 2) d = addDays(d, 1);
  return d;
}

function startError(iso: string): string | null {
  if (isValidStart(iso, NO_START)) return null;
  for (const n of [1, 2]) {
    const d = addDays(iso, n);
    const name = holidaysBH(+d.slice(0, 4), { carnival: false }).get(d);
    if (name) return `As férias não podem começar 2 dias antes de um feriado (${name}). Escolha outra data.`;
  }
  const wd = weekday(iso);
  if (wd === 0 || wd === 6 || holidaysBH(+iso.slice(0, 4), { carnival: false }).has(iso)) return 'Escolha um dia útil para começar as férias.';
  return `As férias não podem começar numa ${wd === 4 ? 'quinta' : 'sexta'}: faltam 2 dias para o fim de semana. Escolha de domingo a quarta.`;
}

/** Empty counts as 0; otherwise a finite integer/number >= 0. */
function num(input: HTMLInputElement, integer: boolean, msg: string, errors: Map<string, string>): number | null {
  const v = input.value.trim() === '' ? 0 : parseBRL(input.value);
  if (v === null || v < 0 || (integer && !Number.isInteger(v))) { errors.set(input.id, msg); return null; }
  return v;
}

function render(events: { date: string; title: string; amount: number; detail: string }[]) {
  const ol = document.getElementById('timeline')!;
  if (!events.length) {
    const li = document.createElement('li');
    li.className = 'timeline-empty';
    li.textContent = EMPTY;
    ol.replaceChildren(li);
    return;
  }
  ol.replaceChildren(...events.map((e) => {
    const day = +e.date.slice(8, 10), mi = +e.date.slice(5, 7) - 1;
    const pos = e.title === 'Pagamento das férias';
    const li = document.createElement('li');
    const badge = document.createElement('div');
    badge.className = 'timeline__badge';
    badge.setAttribute('aria-hidden', 'true');
    const b = document.createElement('b'); b.textContent = String(day).padStart(2, '0');
    const m = document.createElement('span'); m.textContent = MONTHS[mi].slice(0, 3).toUpperCase();
    badge.append(b, m);
    const body = document.createElement('div');
    body.className = 'timeline__body';
    body.setAttribute('aria-hidden', 'true');
    const t = document.createElement('span'); t.className = 'timeline__title'; t.textContent = e.title;
    const a = document.createElement('span'); a.className = pos ? 'timeline__amount pos' : 'timeline__amount'; a.textContent = formatBRL(e.amount);
    const d = document.createElement('span'); d.className = 'timeline__detail'; d.textContent = e.detail;
    body.append(t, a, d);
    const vh = document.createElement('span');
    vh.className = 'vh';
    vh.textContent = `${day} de ${MONTHS[mi]}: ${e.title}, ${formatBRL(e.amount)}. ${e.detail}`;
    li.append(badge, body, vh);
    return li;
  }));
}

function update() {
  const year = new Date().getUTCFullYear();
  (document.getElementById('adv-fields') as HTMLElement).hidden = !adv.checked;
  const errors = new Map<string, string>();
  const base = parseBRL(salary.value);
  if (base === null || base <= 0) errors.set(salary.id, MSG_SALARY);
  if (!start.value) errors.set(start.id, MSG_START);
  else { const e = startError(start.value); if (e) errors.set(start.id, e); }
  const d = num(days, true, MSG_INT, errors);
  const s = num(sold, true, MSG_INT, errors);
  const p = payday.value.trim() === '' ? null : parseBRL(payday.value);
  if (p === null || !Number.isInteger(p) || p < 1 || p > 10) errors.set(payday.id, MSG_PAYDAY);
  let advance: { amount: number; day: number } | undefined;
  if (adv.checked) {
    const amt = num(advAmount, false, MSG_AMOUNT, errors);
    const day = advDay.value.trim() === '' ? null : parseBRL(advDay.value);
    if (day === null || !Number.isInteger(day) || day < 1 || day > 28) errors.set(advDay.id, MSG_ADVDAY);
    else if (amt !== null) advance = { amount: amt, day };
  }
  if (d !== null && s !== null && !errors.has(salary.id)) {
    const r = calcVacation({ salary: base!, days: d, soldDays: s, averageExtras: 0, dependents: 0, year });
    if (r.errors.days) errors.set(days.id, r.errors.days);
    if (r.errors.soldDays) errors.set(sold.id, r.errors.soldDays);
  }

  const why = document.getElementById('why-card') as HTMLElement;
  if (errors.size) {
    render([]);
    why.hidden = true;
  } else {
    const r = calcVacationMonth({ salary: base!, start: start.value, days: d!, soldDays: s!, dependents: 0, payday: p!, advance });
    render(r.events);
    const vac = r.events.find((e) => e.title === 'Pagamento das férias')!;
    document.getElementById('why-text')!.textContent =
      `Os dias de férias já foram pagos adiantado, no dia ${dm(vac.date)}. Por isso os salários dos meses seguintes pagam só os dias em que você trabalhou. O dinheiro não sumiu: ele chegou antes.`;
    why.hidden = false;
    const t = calcVacation({ salary: base!, days: d!, soldDays: s!, averageExtras: 0, dependents: 0, year });
    updateTableNote(t.tableYear, t.fallback, year);
  }

  const next = new Set([...errors.keys()].filter((id) => touched.has(id)));
  shown.forEach((id) => { if (!next.has(id)) setFieldError(id, null); });
  next.forEach((id) => setFieldError(id, errors.get(id)!));
  shown = next;
}

// Prefill from the vacation page (?salario=&dias=&vendidos=) when valid.
const q = new URLSearchParams(location.search);
const n = (k: string) => (q.has(k) && q.get(k) !== '' ? Number(q.get(k)) : NaN);
if (n('salario') > 0) salary.value = formatBRL(n('salario')).replace(/^R\$\s*/, '');
if (Number.isInteger(n('dias')) && n('dias') >= 5 && n('dias') <= 30) days.value = String(n('dias'));
if (Number.isInteger(n('vendidos')) && n('vendidos') >= 0 && n('vendidos') <= 10) sold.value = String(n('vendidos'));
start.value = defaultStart();

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', update);
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text]') || t === start) { touched.add(t.id); update(); }
});
start.addEventListener('change', () => { touched.add(start.id); update(); });
update();

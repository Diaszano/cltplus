import { canEstimate } from '../lib/tables';
import { missingTaxRules, showTaxSources } from './tax-period';
import { calcVacationMonth, type TimelineEvent } from '../lib/vacation-month';
import { formatBRL } from '../lib/money';
import { addDays, MONTHS } from '../lib/calendar/dates';
import { isValidStart } from '../lib/calendar/best-dates';
import type { CalendarOptions, HolidayCity } from '../lib/calendar/holidays';
import { parseVacationMonthQuery, validateVacationMonthForm } from '../lib/validation';
import { formatField, syncErrors, todayISO, updateTableNote } from './form';
import { initFormPersistence, isTemporarySimulation, restoreForm } from './persist';

const form = document.getElementById('month-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [
  salary,
  start,
  days,
  sold,
  extras,
  deps,
  alimony,
  otherDed,
  payday,
  thirteenth,
  saturday,
  adv,
  advAmount,
  advDay,
] = [
  'salario',
  'inicio',
  'dias',
  'vendidos',
  'adicionais',
  'dependentes',
  'pensao',
  'outros-descontos',
  'pagamento',
  'decimo',
  'sabado',
  'adiantamento',
  'adv-valor',
  'adv-dia',
].map(el);
const city = document.getElementById('cidade') as HTMLSelectElement;
const calendarOptions = (): CalendarOptions => ({
  city: city.value as HolidayCity,
  carnival: el('carnaval').checked,
  corpusChristi: el('corpus-christi').checked,
});
const touched = new Set<string>();
let shown = new Set<string>();

const EMPTY = 'Preencha os dados para ver o que cai na conta.';

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** First allowed start at least 30 days ahead (art. 135 notice). */
function defaultStart(): string {
  const opts = { workSaturday: saturday.checked, ...calendarOptions() };
  let d = addDays(todayISO(), 30);
  while (!isValidStart(d, opts)) d = addDays(d, 1);
  return d;
}

function render(events: TimelineEvent[], tableYear = 0, emptyText = EMPTY) {
  const ol = document.getElementById('timeline')!;
  if (!events.length) {
    const li = document.createElement('li');
    li.className = 'timeline-empty';
    li.textContent = emptyText;
    ol.replaceChildren(li);
    return;
  }
  const estimated = events.some((e) => e.unavailable);
  const note = document.createElement('li');
  note.className = 'timeline-note';
  note.textContent = `Estimativa com as tabelas de ${tableYear}: ainda não há tabela oficial de INSS e IR para este período. Os valores podem mudar quando ela for publicada.`;
  ol.replaceChildren(
    ...(estimated ? [note] : []),
    ...events.map((e) => {
      const day = +e.date.slice(8, 10),
        mi = +e.date.slice(5, 7) - 1;
      const pos = e.title === 'Pagamento das férias';
      const li = document.createElement('li');
      const badge = document.createElement('div');
      badge.className = 'timeline__badge';
      badge.setAttribute('aria-hidden', 'true');
      const b = document.createElement('b');
      b.textContent = String(day).padStart(2, '0');
      const m = document.createElement('span');
      m.textContent = MONTHS[mi].slice(0, 3).toUpperCase();
      badge.append(b, m);
      const body = document.createElement('div');
      body.className = 'timeline__body';
      body.setAttribute('aria-hidden', 'true');
      const t = document.createElement('span');
      t.className = 'timeline__title';
      t.textContent = e.title;
      const a = document.createElement('span');
      a.className = `timeline__amount${pos && !e.unavailable ? ' pos' : ''}${e.unavailable ? ' is-estimate' : ''}`;
      a.textContent = formatBRL(e.amount);
      const d = document.createElement('span');
      d.className = 'timeline__detail';
      d.textContent = e.unavailable ? `Estimativa · ${e.detail}` : e.detail;
      body.append(t, a, d);
      const vh = document.createElement('span');
      vh.className = 'vh';
      vh.textContent = `${day} de ${MONTHS[mi]}: ${e.title}, ${e.unavailable ? 'estimativa, ' : ''}${formatBRL(e.amount)}. ${e.detail}`;
      li.append(badge, body, vh);
      return li;
    }),
  );
}

function update() {
  (document.getElementById('adv-fields') as HTMLElement).hidden = !adv.checked;
  const payTypeEl = form.querySelector<HTMLInputElement>('input[name="pagamento-tipo"]:checked');
  const pagamentoTipo = payTypeEl?.value === 'calendar' ? 'calendar' : 'business';
  document.getElementById('pagamento-suffix')!.textContent =
    pagamentoTipo === 'calendar' ? 'do mês seguinte' : 'º dia útil do mês seguinte';

  const calendar = calendarOptions();
  const res = validateVacationMonthForm({
    salario: salary.value,
    inicio: start.value,
    dias: days.value,
    vendidos: sold.value,
    adicionais: extras.value,
    dependentes: deps.value,
    pensao: alimony.value,
    'outros-descontos': otherDed.value,
    pagamento: payday.value,
    pagamentoTipo,
    calendar,
    decimo: thirteenth.checked,
    sabado: saturday.checked,
    adiantamento: adv.checked,
    'adv-valor': advAmount.value,
    'adv-dia': advDay.value,
  });

  const why = document.getElementById('why-card') as HTMLElement;
  if (!res.ok) {
    render([]);
    why.hidden = true;
    shown = syncErrors(res.errors, touched, shown);
    return;
  }

  const r = calcVacationMonth({ ...res.data, calendar });
  showTaxSources(r.periods);
  if (r.fallback && !r.periods.every(canEstimate)) {
    // periods before the first official table are never estimated with newer ones
    render([], 0, missingTaxRules);
    why.hidden = true;
    return;
  }
  render(r.events, r.tableYear);
  const vac = r.events.find((e) => e.title === 'Pagamento das férias')!;
  document.getElementById('why-text')!.textContent =
    `Os dias de férias já foram pagos adiantado, no dia ${dm(vac.date)}. Por isso os salários dos meses seguintes pagam só os dias em que você trabalhou. O dinheiro não sumiu: ele chegou antes.`;
  why.hidden = false;
  updateTableNote(r.tableYear, r.fallback, Number(vac.date.slice(0, 4)));
  shown = syncErrors(new Map(), touched, shown);
}

restoreForm(form, 'cltplus:form:salario-mes-ferias:v1');
// Prefill from the vacation page (?salario=&dias=&vendidos=&dependentes=&adicionais=&pensao=&decimo=) when valid.
const query = parseVacationMonthQuery(isTemporarySimulation() ? '' : location.search);
const fmtInput = (v: number) => formatBRL(v).replace(/^R\$\s*/, '');
if (query.salario !== undefined) salary.value = fmtInput(query.salario);
if (query.dias !== undefined) days.value = String(query.dias);
if (query.vendidos !== undefined) sold.value = String(query.vendidos);
if (query.adicionais !== undefined) extras.value = fmtInput(query.adicionais);
if (query.dependentes !== undefined) deps.value = String(query.dependentes);
if (query.pensao !== undefined) alimony.value = fmtInput(query.pensao);
if (query.decimo) thirteenth.checked = true;
if (query.sabado) saturday.checked = true;
if (query.inicio !== undefined) start.value = query.inicio;
else if (!start.value) start.value = defaultStart();
initFormPersistence(form, 'cltplus:form:salario-mes-ferias:v1');

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', update);
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text]') || t === start) {
    if (t.matches('input[type=text]')) formatField(t);
    touched.add(t.id);
    update();
  }
});
form.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.matches('input[type=text]')) {
    formatField(t);
    touched.add(t.id);
    update();
  }
});
start.addEventListener('change', () => {
  touched.add(start.id);
  update();
});
update();

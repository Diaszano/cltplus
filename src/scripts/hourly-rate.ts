import { canEstimate } from '../lib/tables';
import { initTaxPeriod, missingTaxRules, readTaxPeriod, showTaxSources } from './tax-period';
import { calcHourlyRate } from '../lib/hourly-rate';
import { formatBRL, parseBRL, parseHours } from '../lib/money';
import { MSG_DEPENDENTS, MSG_HOURS, MSG_HOURS_MAX, MSG_VACATION_SALARY } from '../lib/validation';
import { formatField, showResult, syncErrors, updateTableNote, type ResultRow } from './form';
import { initScheduleField } from './schedule';
import { initFormPersistence, restoreForm } from './persist';

const form = document.getElementById('hourly-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [salaryInput, extrasInput, depsInput, simHoursInput, hoursDayInput] = [
  'salario',
  'adicionais',
  'dependentes',
  'horas-simuladas',
  'horas-dia',
].map(el);

const touched = new Set<string>();
let shown = new Set<string>();

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function formatHoursLabel(h: number): string {
  return Number.isInteger(h) ? String(h) : Number(h.toFixed(2)).toString().replace('.', ',');
}

restoreForm(form, 'cltplus:form:valor-hora:v1');
const scheduleCtrl = initScheduleField(() => update());

function update() {
  const errors = new Map<string, string>();
  const salary = parseBRL(salaryInput.value);
  if (salary === null || salary <= 0) errors.set(salaryInput.id, MSG_VACATION_SALARY);

  const extrasRaw = extrasInput.value.trim();
  const extras = extrasRaw === '' ? 0 : parseBRL(extrasRaw);
  if (extras === null || extras < 0) {
    errors.set(extrasInput.id, 'Informe um valor válido, como 350,00.');
  }

  const depsRaw = depsInput.value.trim();
  const dependents = depsRaw === '' ? 0 : parseBRL(depsRaw);
  if (dependents === null || dependents < 0 || !Number.isInteger(dependents)) {
    errors.set(depsInput.id, MSG_DEPENDENTS);
  }

  const simRaw = simHoursInput.value.trim();
  const simulatedHours = simRaw === '' ? 0 : parseHours(simRaw);
  if (simulatedHours === null) errors.set(simHoursInput.id, MSG_HOURS);
  else if (simulatedHours > 744) errors.set(simHoursInput.id, MSG_HOURS_MAX);

  if (errors.size > 0) {
    const visible = [...errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !errors.has(salaryInput.id) && visible ? MSG_FIX : undefined);
    shown = syncErrors(errors, touched, shown);
    return;
  }

  const monthlyHours = scheduleCtrl.getMonthlyHoursNumber();
  const parsedDay = parseHours(hoursDayInput.value);
  const hoursPerDay = parsedDay !== null && parsedDay > 0 ? parsedDay : 8;

  const period = readTaxPeriod(form);
  const year = Number(period.paidOn.slice(0, 4));
  showTaxSources(period.competence, period.paidOn);
  const r = calcHourlyRate({
    salary: salary!,
    monthlyHours,
    hoursPerDay,
    dependents: dependents!,
    extras: extras!,
    simulatedHours: simulatedHours!,
    year,
    period,
  });
  updateTableNote(r.tableYear, r.fallback, year);
  if (r.fallback && !canEstimate(period)) {
    showResult('resultado', null, missingTaxRules);
    return;
  }

  const rows: ResultRow[] = [
    { label: 'Hora bruta (base CLT)', value: formatBRL(r.grossHour) },
    {
      label: 'Hora líquida (no bolso)',
      value: formatBRL(r.netHour),
      sub: 'Após INSS e IR',
      tone: 'pos',
    },
  ];
  if (r.netWithExtrasHour !== undefined) {
    rows.push({
      label: 'Hora líquida + benefícios',
      value: formatBRL(r.netWithExtrasHour),
      sub: `Considerando ${formatBRL(extras!)}/mês extras`,
      tone: 'pos',
    });
  }
  rows.push(
    {
      label: `Dia trabalhado (${formatHoursLabel(hoursPerDay)}h)`,
      value: formatBRL(r.grossDay),
      sub: `${formatBRL(r.netDay)} líquidos`,
    },
    { label: 'Valor do minuto', value: formatBRL(r.grossMinute) },
    { label: 'Hora extra 50%', value: formatBRL(r.overtime50), sub: 'Dias úteis' },
    { label: 'Hora extra 100%', value: formatBRL(r.overtime100), sub: 'Domingos e feriados' },
    {
      label: 'Hora noturna (22h às 5h)',
      value: formatBRL(r.nightHour),
      sub: 'Hora reduzida de 52m30s + 20%',
    },
  );
  if (simulatedHours! > 0) {
    rows.push({
      label: `Total por ${formatHoursLabel(simulatedHours!)}h trabalhadas`,
      value: formatBRL(r.simulatedGross),
      sub: `${formatBRL(r.simulatedNet)} líquidos`,
      strong: true,
      tone: 'pos',
    });
  }

  const sub = `${formatBRL(r.netHour)} líquidos por hora · base ${monthlyHours}h/mês`;
  showResult('resultado', r.grossHour, sub, rows);
  shown = syncErrors(new Map(), touched, shown);
}

initTaxPeriod(form);
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', update);
form.addEventListener('change', update);
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text]')) {
    formatField(t);
    touched.add(t.id);
    initFormPersistence(form, 'cltplus:form:valor-hora:v1');
    update();
  }
});
form.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.matches('input[type=text]')) {
    formatField(t);
    touched.add(t.id);
    initFormPersistence(form, 'cltplus:form:valor-hora:v1');
    update();
  }
});
initFormPersistence(form, 'cltplus:form:valor-hora:v1');
update();

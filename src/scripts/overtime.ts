import { canEstimate } from '../lib/tables';
import { initTaxPeriod, missingTaxRules, readTaxPeriod, showTaxSources } from './tax-period';
import { calcOvertime } from '../lib/overtime';
import { formatBRL } from '../lib/money';
import { validateOvertimeForm } from '../lib/validation';
import {
  formatField,
  showResult,
  signedBRL,
  syncErrors,
  updateTableNote,
  type ResultRow,
} from './form';
import { initScheduleField } from './schedule';
import { initFormPersistence, restoreForm } from './persist';

const form = document.getElementById('overtime-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [
  salary,
  monthlyHours,
  hours50,
  hours100,
  hoursNight,
  includeDsr,
  businessDays,
  restDays,
  deps,
] = [
  'salario',
  'jornada',
  'horas50',
  'horas100',
  'horas-noturnas',
  'incluir-dsr',
  'dias-uteis',
  'domingos-feriados',
  'dependentes',
].map(el);
const dsrFields = document.getElementById('dsr-fields') as HTMLElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function formatHoursLabel(h: number): string {
  return Number.isInteger(h) ? String(h) : Number(h.toFixed(2)).toString().replace('.', ',');
}

restoreForm(form, 'cltplus:form:hora-extra:v1');
const scheduleCtrl = initScheduleField(() => update());

function update() {
  dsrFields.hidden = !includeDsr.checked;

  const res = validateOvertimeForm({
    salario: salary.value,
    jornada: scheduleCtrl ? scheduleCtrl.getMonthlyHoursRaw() : monthlyHours.value,
    horas50: hours50.value,
    horas100: hours100.value,
    'horas-noturnas': hoursNight.value,
    'incluir-dsr': includeDsr.checked,
    'dias-uteis': businessDays.value,
    'domingos-feriados': restDays.value,
    dependentes: deps.value,
  });

  if (!res.ok) {
    const visible = [...res.errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !res.errors.has(salary.id) && visible ? MSG_FIX : undefined);
    shown = syncErrors(res.errors, touched, shown);
    return;
  }

  const data = res.data;
  const period = readTaxPeriod(form);
  const year = Number(period.paidOn.slice(0, 4));
  showTaxSources(period.competence, period.paidOn);
  const r = calcOvertime({ ...data, year, period });
  updateTableNote(r.tableYear, r.fallback, year);
  if (r.fallback && !canEstimate(period)) {
    showResult('resultado', null, missingTaxRules);
    return;
  }

  const rows: ResultRow[] = [];
  if (r.overtime50 > 0) {
    rows.push({
      label: `Horas extras 50% (${formatHoursLabel(data.hours50)}h)`,
      value: formatBRL(r.overtime50),
      sub: `${formatBRL(r.rate50)}/h`,
    });
  }
  if (r.overtime100 > 0) {
    rows.push({
      label: `Horas extras 100% (${formatHoursLabel(data.hours100)}h)`,
      value: formatBRL(r.overtime100),
      sub: `${formatBRL(r.rate100)}/h`,
    });
  }
  if (r.overtimeNight > 0) {
    rows.push({
      label: `Horas extras noturnas (${formatHoursLabel(data.hoursNight)}h)`,
      value: formatBRL(r.overtimeNight),
      sub: `${formatHoursLabel(r.reducedNightHours)}h reduzidas · ${formatBRL(r.rateNight)}/h`,
    });
  }
  if (r.dsr > 0) {
    rows.push({
      label: 'Reflexo no DSR',
      value: signedBRL(r.dsr, '+'),
      sub: `${data.restDays} descanso(s) / ${data.businessDays} dias úteis`,
      tone: 'pos',
    });
  }
  rows.push(
    { label: 'Total bruto das horas extras', value: formatBRL(r.gross), strong: true },
    {
      label: 'INSS adicional',
      value: signedBRL(r.inss, '-'),
      sub: 'Diferença sobre o salário + extras',
    },
    {
      label: 'Imposto de Renda adicional',
      value: signedBRL(r.irrf, '-'),
      sub: `Diferença na folha (regra de ${r.tableYear})`,
    },
    { label: 'Líquido das horas extras', value: formatBRL(r.net), strong: true, tone: 'pos' },
  );
  if (r.fgts > 0) {
    rows.push({
      label: 'FGTS depositado pela empresa (8%)',
      value: signedBRL(r.fgts, '+'),
      sub: 'Não é descontado de você; vai para sua conta FGTS',
      tone: 'pos',
    });
  }

  const sub = `Hora normal: ${formatBRL(r.hourlyRate)} (base ${data.monthlyHours}h)`;
  showResult('resultado', r.net, sub, rows);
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
    initFormPersistence(form, 'cltplus:form:hora-extra:v1');
    update();
  }
});
form.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.matches('input[type=text]')) {
    formatField(t);
    touched.add(t.id);
    initFormPersistence(form, 'cltplus:form:hora-extra:v1');
    update();
  }
});
initFormPersistence(form, 'cltplus:form:hora-extra:v1');
update();

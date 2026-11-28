import { calcNetSalary, MONTHLY_HOURS, type Item } from '../lib/net-salary';
import { formatBRL } from '../lib/money';
import { validateNetSalaryForm } from '../lib/validation';
import {
  formatField,
  readItems,
  restoreItemList,
  showResult,
  signedBRL,
  syncErrors,
  todayISO,
  updateTableNote,
  type RawItem,
  type ResultRow,
} from './form';
import { initScheduleField } from './schedule';
import { initFormPersistence, restoreForm } from './persist';

const form = document.getElementById('net-form') as HTMLFormElement;
const salaryInput = document.getElementById('salario') as HTMLInputElement;
const depInput = document.getElementById('dependentes') as HTMLInputElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

const ITEMS_KEY = 'cltplus:items:salario-liquido:v1';

restoreForm(form, 'cltplus:form:salario-liquido:v1');
try {
  const rawItems = localStorage.getItem(ITEMS_KEY);
  if (rawItems) {
    const parsed = JSON.parse(rawItems) as { ganhos?: RawItem[]; descontos?: RawItem[] };
    if (parsed.ganhos) restoreItemList('ganhos', parsed.ganhos);
    if (parsed.descontos) restoreItemList('descontos', parsed.descontos);
  }
} catch {}
const scheduleCtrl = initScheduleField(() => update());
initFormPersistence(form, 'cltplus:form:salario-liquido:v1');

function update() {
  try {
    localStorage.setItem(
      ITEMS_KEY,
      JSON.stringify({ ganhos: readItems('ganhos'), descontos: readItems('descontos') }),
    );
  } catch {}
  const year = Number(todayISO().slice(0, 4));
  const res = validateNetSalaryForm({
    salario: salaryInput.value,
    dependentes: depInput.value,
    jornada: scheduleCtrl?.getMonthlyHoursRaw(),
    ganhos: readItems('ganhos'),
    descontos: readItems('descontos'),
  });
  let errors: Map<string, string>;

  if (!res.ok) {
    errors = res.errors;
    // "Corrija…" only makes sense once a marked field is actually visible.
    const visible = [...errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !errors.has(salaryInput.id) && visible ? MSG_FIX : undefined);
  } else {
    errors = new Map<string, string>();
    const { baseSalary, dependents, earnings, deductions, monthlyHours } = res.data;
    const r = calcNetSalary({
      baseSalary,
      earnings: earnings.map((e) => e.item),
      deductions: deductions.map((d) => d.item),
      dependents,
      year,
      monthlyHours: monthlyHours ?? MONTHLY_HOURS,
    });
    Object.entries(r.errors).forEach(([idx, msg]) =>
      errors.set(deductions[Number(idx)].inputId, msg),
    );
    const rate =
      r.inssBase > 0 ? ((r.inss / r.inssBase) * 100).toFixed(1).replace('.', ',') : '0,0';
    const rule = `regra de ${r.tableYear}`;
    const irSub =
      r.irrfBase <= 5000
        ? `Isento até R$ 5.000 (${rule})`
        : r.irrfBase <= 7350
          ? r.irrf === 0
            ? `Zerado pela redução da ${rule}`
            : `Já com a redução da ${rule}`
          : undefined;
    const taxableEarnings = r.earnings.filter((e) => !e.exempt);
    const exemptEarnings = r.earnings.filter((e) => e.exempt);
    const deductionSub = (it: Item) => {
      if (it.kind === 'alimony') return 'Abate da base do IR';
      if (it.kind === 'absence') {
        if (it.mode === 'days') {
          return `${it.amount} ${it.amount === 1 ? 'dia faltado' : 'dias faltados'} · reduz base do INSS e do IR`;
        }
        if (it.mode === 'hours') {
          const h = Number.isInteger(it.amount)
            ? String(it.amount)
            : Number(it.amount.toFixed(2)).toString().replace('.', ',');
          return `${h}h faltadas (base ${monthlyHours ?? MONTHLY_HOURS}h) · reduz base do INSS e do IR`;
        }
        return 'Reduz base do INSS e do IR';
      }
      return undefined;
    };
    const rows: ResultRow[] = [
      { label: 'Salário base', value: formatBRL(baseSalary) },
      ...taxableEarnings.map((e) => ({
        label: e.name,
        value: signedBRL(e.value, '+'),
        sub: e.detail,
        tone: 'pos' as const,
      })),
      {
        label: 'Total bruto',
        value: formatBRL(r.gross),
        strong: true,
        sub: r.exemptTotal > 0 ? 'Base tributável (sem auxílios isentos)' : undefined,
      },
      {
        label: 'INSS',
        value: signedBRL(r.inss, '-'),
        sub:
          r.inssBase !== r.gross
            ? `Alíquota efetiva ${rate}% sobre ${formatBRL(r.inssBase)}`
            : `Alíquota efetiva ${rate}%`,
      },
      { label: 'Imposto de Renda', value: signedBRL(r.irrf, '-'), sub: irSub },
      ...r.deductions.map((d, idx) => ({
        label: d.name,
        value: signedBRL(d.value, '-'),
        sub: deductionSub(deductions[idx].item),
        tone: 'neg' as const,
      })),
      ...exemptEarnings.map((e) => ({
        label: e.name,
        value: signedBRL(e.value, '+'),
        sub: e.detail,
        tone: 'pos' as const,
      })),
      { label: 'Salário líquido', value: formatBRL(r.net), strong: true, tone: 'pos' },
    ];
    const resultSub =
      r.exemptTotal > 0
        ? `por mês (${formatBRL(r.gross)} bruto + ${formatBRL(r.exemptTotal)} em auxílios)`
        : `por mês, de ${formatBRL(r.gross)} bruto`;
    showResult('resultado', r.net, resultSub, rows);
    updateTableNote(r.tableYear, r.fallback, year);
  }

  shown = syncErrors(errors, touched, shown);
}

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', update);
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text]')) {
    formatField(t);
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
update();

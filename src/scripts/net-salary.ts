import { canEstimate } from '../lib/tables';
import { initTaxPeriod, missingTaxRules, readTaxPeriod, showTaxSources } from './tax-period';
import { payrollGuideHref, type PayrollGuideId } from '../lib/payroll-guide';
import { initPayslipComparison } from './payslip';
import { calcNetSalary, MONTHLY_HOURS, type Item } from '../lib/net-salary';
import { formatBRL, round2 } from '../lib/money';
import { validateNetSalaryForm } from '../lib/validation';
import {
  formatField,
  readItems,
  restoreItemList,
  showResult,
  signedBRL,
  syncErrors,
  updateTableNote,
  type RawItem,
  type ResultRow,
} from './form';
import { initScheduleField } from './schedule';
import {
  initFormPersistence,
  restoreForm,
  readSimulationItem,
  writeSimulationItem,
} from './persist';

const form = document.getElementById('net-form') as HTMLFormElement;
const salaryInput = document.getElementById('salario') as HTMLInputElement;
const depInput = document.getElementById('dependentes') as HTMLInputElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

const ITEMS_KEY = 'cltplus:items:salario-liquido:v1';

restoreForm(form, 'cltplus:form:salario-liquido:v1');
try {
  const rawItems = readSimulationItem(ITEMS_KEY);
  if (rawItems) {
    const parsed = JSON.parse(rawItems) as { ganhos?: RawItem[]; descontos?: RawItem[] };
    if (parsed.ganhos) restoreItemList('ganhos', parsed.ganhos);
    if (parsed.descontos) restoreItemList('descontos', parsed.descontos);
  }
} catch {}
const comparison = initPayslipComparison();
initTaxPeriod(form);
const scheduleCtrl = initScheduleField(() => update());
initFormPersistence(form, 'cltplus:form:salario-liquido:v1');

function update() {
  writeSimulationItem(
    ITEMS_KEY,
    JSON.stringify({ ganhos: readItems('ganhos'), descontos: readItems('descontos') }),
  );
  render();
}

function render() {
  const period = readTaxPeriod(form);
  const year = Number(period.paidOn.slice(0, 4));
  showTaxSources(period.competence, period.paidOn);
  comparison.hide();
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
      period,
      monthlyHours: monthlyHours ?? MONTHLY_HOURS,
    });
    Object.entries(r.errors).forEach(([idx, msg]) =>
      errors.set(deductions[Number(idx)].inputId, msg),
    );
    const rate =
      r.inssBase > 0 ? ((r.inss / r.inssBase) * 100).toFixed(1).replace('.', ',') : '0,0';
    updateTableNote(r.tableYear, r.fallback, year);
    if (r.fallback && !canEstimate(period)) {
      showResult('resultado', null, missingTaxRules);
      shown = syncErrors(errors, touched, shown);
      return;
    }
    const ir = r.irrfTrace;
    const irSub = ir.method === 'legal' ? 'Deduções legais' : 'Desconto simplificado';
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
        guideHref: payrollGuideHref('inss'),
        calculation: r.inssTrace.brackets.map(({ base, rate, tax }) => {
          const adjustment = round2(tax - round2(base * rate));
          const note = adjustment ? ` (ajuste de arredondamento de ${formatBRL(adjustment)})` : '';
          return `${(rate * 100).toLocaleString('pt-BR')}% sobre ${formatBRL(base)}. Contribuição de ${formatBRL(tax)}${note}.`;
        }),
        sub:
          r.inssBase !== r.gross
            ? `Alíquota efetiva ${rate}% sobre ${formatBRL(r.inssBase)}`
            : `Alíquota efetiva ${rate}%`,
      },
      {
        label: 'Imposto de Renda',
        value: signedBRL(r.irrf, '-'),
        sub: irSub,
        guideHref: payrollGuideHref('irrf'),
        calculation: [
          `Rendimento tributável de ${formatBRL(r.irrfBase)}.`,
          `Base com deduções legais de ${formatBRL(ir.legalBase)}.`,
          `Base com desconto simplificado de ${formatBRL(ir.simplifiedBase)}.`,
          `Alíquota da faixa de ${(ir.rate * 100).toLocaleString('pt-BR')}% e parcela a deduzir de ${formatBRL(ir.bracketDeduction)}.`,
          `Imposto antes da redução de ${formatBRL(ir.beforeReduction)}.`,
          `Redução aplicada de ${formatBRL(ir.reduction)}.`,
        ],
      },
      ...r.deductions.map((d, idx) => ({
        label: d.name,
        value: signedBRL(d.value, '-'),
        sub: deductionSub(deductions[idx].item),
        guideHref: deductionGuide(deductions[idx].item),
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
    comparison.render([
      { id: 'inss', name: 'INSS', value: r.inss, href: payrollGuideHref('inss') },
      { id: 'irrf', name: 'Imposto de Renda', value: r.irrf, href: payrollGuideHref('irrf') },
      ...r.deductions.map((d, index) => ({
        ...d,
        id: deductions[index].inputId,
        href: deductionGuide(deductions[index].item),
      })),
    ]);
  }

  shown = syncErrors(errors, touched, shown);
}

const deductionGuides: Partial<Record<NonNullable<Item['kind']>, PayrollGuideId>> = {
  transport: 'vale-transporte',
  meal: 'vale-alimentacao',
  absence: 'faltas',
  alimony: 'pensao',
};

function deductionGuide(item: Item) {
  const id = item.kind && deductionGuides[item.kind];
  return id ? payrollGuideHref(id) : undefined;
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
render();

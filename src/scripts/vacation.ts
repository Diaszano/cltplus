import { canEstimate } from '../lib/tables';
import { initTaxPeriod, missingTaxRules, readTaxPeriod, showTaxSources } from './tax-period';
import { calcVacation } from '../lib/vacation';
import { formatBRL } from '../lib/money';
import { withBase } from '../lib/url';
import { validateVacationForm } from '../lib/validation';
import {
  formatField,
  showResult,
  signedBRL,
  syncErrors,
  updateTableNote,
  type ResultRow,
} from './form';
import { initFormPersistence, isTemporarySimulation, restoreForm } from './persist';

const form = document.getElementById('vac-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [salary, days, sold, extras, deps, alimony, thirteenth] = [
  'salario',
  'dias',
  'vendidos',
  'adicionais',
  'dependentes',
  'pensao',
  'decimo',
].map(el);
const link = document.getElementById('month-link') as HTMLAnchorElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function update() {
  const res = validateVacationForm({
    salario: salary.value,
    dias: days.value,
    vendidos: sold.value,
    adicionais: extras.value,
    dependentes: deps.value,
    pensao: alimony.value,
    decimo: thirteenth.checked,
  });

  if (!res.ok) {
    link.href = withBase('/salario-mes-ferias');
    const visible = [...res.errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !res.errors.has(salary.id) && visible ? MSG_FIX : undefined);
    shown = syncErrors(res.errors, touched, shown);
    return;
  }

  const data = res.data;
  const params = new URLSearchParams();
  params.set('salario', String(data.salary));
  params.set('dias', String(data.days));
  params.set('vendidos', String(data.soldDays));
  params.set('dependentes', String(data.dependents));
  params.set('adicionais', String(data.averageExtras));
  if (data.alimony > 0) params.set('pensao', String(data.alimony));
  if (data.advanceThirteenth) params.set('decimo', '1');
  link.href = isTemporarySimulation()
    ? withBase('/salario-mes-ferias')
    : withBase(`/salario-mes-ferias?${params}`);

  const period = readTaxPeriod(form);
  const year = Number(period.paidOn.slice(0, 4));
  showTaxSources(period.competence, period.paidOn);
  const r = calcVacation({ ...data, year, period });
  updateTableNote(r.tableYear, r.fallback, year);
  if (r.fallback && !canEstimate(period)) {
    showResult('resultado', null, missingTaxRules);
    return;
  }

  const rate = r.gross > 0 ? ((r.inss / r.gross) * 100).toFixed(1).replace('.', ',') : '0,0';
  const method = r.irrfMethod === 'simplified' ? 'desconto simplificado' : 'deduções legais';
  const reduction = r.irrfReduction > 0 ? ` · redução de ${formatBRL(r.irrfReduction)}` : '';
  const irSub = `Calculado separado do salário (${method})${reduction}`;
  const rows: ResultRow[] = [
    { label: `Férias (${data.days} dias)`, value: formatBRL(r.vacationPay) },
    { label: '1/3 constitucional', value: formatBRL(r.third) },
    { label: 'Total bruto', value: formatBRL(r.gross), strong: true },
    { label: 'INSS', value: signedBRL(r.inss, '-'), sub: `Alíquota efetiva ${rate}%` },
    { label: 'Imposto de Renda', value: signedBRL(r.irrf, '-'), sub: irSub },
  ];
  if (r.alimony > 0)
    rows.push({
      label: 'Pensão alimentícia',
      value: signedBRL(r.alimony, '-'),
      sub: 'Abate da base do IR',
      tone: 'neg',
    });
  if (data.soldDays > 0)
    rows.push(
      {
        label: `Abono (${data.soldDays} dias vendidos)`,
        value: signedBRL(r.allowance, '+'),
        sub: 'Isento de INSS e IR',
        tone: 'pos',
      },
      {
        label: '1/3 do abono',
        value: signedBRL(r.allowanceThird, '+'),
        sub: 'Isento de INSS · entra no IR (SC Cosit 209/2021)',
        tone: 'pos',
      },
    );
  if (r.thirteenthAdvance > 0)
    rows.push({
      label: 'Adiantamento 13º (1ª parcela)',
      value: signedBRL(r.thirteenthAdvance, '+'),
      sub: 'Sem INSS e sem IR nesta parcela',
      tone: 'pos',
    });
  rows.push({ label: 'Férias líquidas', value: formatBRL(r.totalNet), strong: true, tone: 'pos' });
  showResult('resultado', r.totalNet, 'até 2 dias antes de começar as férias', rows);

  shown = syncErrors(new Map(), touched, shown);
}

initTaxPeriod(form);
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
restoreForm(form, 'cltplus:form:ferias:v1');
initFormPersistence(form, 'cltplus:form:ferias:v1');
update();

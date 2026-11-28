import { calcThirteenth } from '../lib/thirteenth';
import { formatBRL } from '../lib/money';
import { validateThirteenthForm } from '../lib/validation';
import {
  formatField,
  showResult,
  signedBRL,
  syncErrors,
  todayISO,
  updateTableNote,
  type ResultRow,
} from './form';
import { initFormPersistence, restoreForm } from './persist';

const form = document.getElementById('thirteenth-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [salary, months, extras, deps, alimony] = [
  'salario',
  'meses',
  'adicionais',
  'dependentes',
  'pensao',
].map(el);
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function selectedInstallments(): 'two' | 'single' {
  const checked = form.querySelector<HTMLInputElement>('input[name="parcelas"]:checked');
  return checked?.value === 'single' ? 'single' : 'two';
}

function update() {
  const year = Number(todayISO().slice(0, 4));
  const installments = selectedInstallments();
  const res = validateThirteenthForm({
    salario: salary.value,
    meses: months.value,
    adicionais: extras.value,
    dependentes: deps.value,
    pensao: alimony.value,
    parcelas: installments,
  });

  if (!res.ok) {
    const visible = [...res.errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !res.errors.has(salary.id) && visible ? MSG_FIX : undefined);
    shown = syncErrors(res.errors, touched, shown);
    return;
  }

  const data = res.data;
  const r = calcThirteenth({
    salary: data.salary,
    monthsWorked: data.monthsWorked,
    averageExtras: data.averageExtras,
    dependents: data.dependents,
    alimony: data.alimony,
    year,
  });

  const rate = r.gross > 0 ? ((r.inss / r.gross) * 100).toFixed(1).replace('.', ',') : '0,0';
  const rule = `regra de ${r.tableYear}`;
  const irSub =
    r.gross <= 5000
      ? `Isento até R$ 5.000 (${rule}) · tributação exclusiva`
      : r.gross <= 7350
        ? `${r.irrf === 0 ? 'Zerado pela redução' : 'Com redução'} da ${rule} · tributação exclusiva`
        : `Tributação exclusiva na fonte (${r.irrfMethod === 'simplified' ? 'desconto simplificado' : 'deduções legais'})`;

  const rows: ResultRow[] = [
    {
      label: `13º bruto (${data.monthsWorked}/12 avos)`,
      value: formatBRL(r.gross),
      strong: true,
    },
  ];
  if (installments === 'two') {
    rows.push({
      label: '1ª parcela (até 30/nov)',
      value: formatBRL(r.firstInstallment),
      sub: '50% do bruto, sem INSS nem IR',
      tone: 'pos',
    });
  }
  rows.push(
    { label: 'INSS', value: signedBRL(r.inss, '-'), sub: `Alíquota efetiva ${rate}%` },
    { label: 'Imposto de Renda', value: signedBRL(r.irrf, '-'), sub: irSub },
  );
  if (r.alimony > 0) {
    rows.push({
      label: 'Pensão alimentícia',
      value: signedBRL(r.alimony, '-'),
      sub: 'Abate da base do IR',
      tone: 'neg',
    });
  }
  if (installments === 'two') {
    rows.push({
      label: '2ª parcela líquida (até 20/dez)',
      value: formatBRL(r.secondInstallment),
      sub: 'Restante com todos os descontos',
      strong: true,
    });
  }
  rows.push({
    label: 'Total líquido do 13º',
    value: formatBRL(r.totalNet),
    strong: true,
    tone: 'pos',
  });

  const sub =
    installments === 'two'
      ? `1ª parcela: ${formatBRL(r.firstInstallment)} · 2ª parcela: ${formatBRL(r.secondInstallment)}`
      : 'Pago em parcela única';
  showResult('resultado', r.totalNet, sub, rows);
  updateTableNote(r.tableYear, r.fallback, year);
  shown = syncErrors(new Map(), touched, shown);
}

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', update);
form.addEventListener('change', update);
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
restoreForm(form, 'cltplus:form:decimo-terceiro:v1');
initFormPersistence(form, 'cltplus:form:decimo-terceiro:v1');
update();

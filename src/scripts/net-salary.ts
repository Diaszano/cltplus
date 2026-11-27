import { calcNetSalary, type Item } from '../lib/net-salary';
import { formatBRL } from '../lib/money';
import { validateNetSalaryForm } from '../lib/validation';
import {
  formatField,
  readItems,
  showResult,
  signedBRL,
  syncErrors,
  todayISO,
  updateTableNote,
  type ResultRow,
} from './form';

const form = document.getElementById('net-form') as HTMLFormElement;
const salaryInput = document.getElementById('salario') as HTMLInputElement;
const depInput = document.getElementById('dependentes') as HTMLInputElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function update() {
  const year = Number(todayISO().slice(0, 4));
  const res = validateNetSalaryForm({
    salario: salaryInput.value,
    dependentes: depInput.value,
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
    const { baseSalary, dependents, earnings, deductions } = res.data;
    const r = calcNetSalary({
      baseSalary,
      earnings: earnings.map((e) => e.item),
      deductions: deductions.map((d) => d.item),
      dependents,
      year,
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
    const deductionSub = (kind?: Item['kind']) =>
      kind === 'alimony'
        ? 'Abate da base do IR'
        : kind === 'absence'
          ? 'Reduz base do INSS e do IR'
          : undefined;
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
        sub: deductionSub(deductions[idx].item.kind),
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

import { calcNetSalary, type Item } from '../lib/net-salary';
import { formatBRL, parseBRL } from '../lib/money';
import { readItems, setFieldError, showResult, signedBRL, type ResultRow } from './form';

const form = document.getElementById('net-form') as HTMLFormElement;
const salaryInput = document.getElementById('salario') as HTMLInputElement;
const depInput = document.getElementById('dependentes') as HTMLInputElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_SALARY = 'Informe o salário base para calcular.';
const MSG_AMOUNT = 'Informe um valor válido, como 150,00.';
const MSG_DEPENDENTS = 'Informe um número inteiro, como 0, 1 ou 2.';
const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function toItems(listId: string, errors: Map<string, string>) {
  return readItems(listId).map((r) => {
    const amount = r.raw.trim() === '' ? 0 : parseBRL(r.raw);
    if (amount === null) errors.set(r.inputId, MSG_AMOUNT);
    return { inputId: r.inputId, item: { name: r.name, mode: r.mode, amount: amount ?? 0, kind: r.kind as Item['kind'] } };
  });
}

function update() {
  const errors = new Map<string, string>();
  const base = parseBRL(salaryInput.value);
  if (base === null || base <= 0) errors.set(salaryInput.id, MSG_SALARY);
  const dep = depInput.value.trim() === '' ? 0 : parseBRL(depInput.value);
  if (dep === null || !Number.isInteger(dep)) errors.set(depInput.id, MSG_DEPENDENTS);
  const earnings = toItems('ganhos', errors);
  const deductions = toItems('descontos', errors);

  if (errors.size) {
    showResult('resultado', null, errors.has(salaryInput.id) ? undefined : MSG_FIX);
  } else {
    const r = calcNetSalary({
      baseSalary: base!, earnings: earnings.map((e) => e.item), deductions: deductions.map((d) => d.item),
      dependents: dep!, year: new Date().getUTCFullYear(),
    });
    Object.entries(r.errors).forEach(([idx, msg]) => errors.set(deductions[Number(idx)].inputId, msg));
    const rate = ((r.inss / r.gross) * 100).toFixed(1).replace('.', ',');
    const irSub = r.irrf === 0 ? 'Isento até R$ 5.000 (regra de 2026)' : r.gross <= 7350 ? 'Já com a redução da regra de 2026' : undefined;
    const rows: ResultRow[] = [
      { label: 'Salário base', value: formatBRL(base!) },
      ...r.earnings.map((e) => ({ label: e.name, value: signedBRL(e.value, '+'), tone: 'pos' as const })),
      { label: 'Total bruto', value: formatBRL(r.gross), strong: true },
      { label: 'INSS', value: signedBRL(r.inss, '-'), sub: `Alíquota efetiva ${rate}%` },
      { label: 'Imposto de Renda', value: signedBRL(r.irrf, '-'), sub: irSub },
      ...r.deductions.map((d) => ({ label: d.name, value: signedBRL(d.value, '-'), tone: 'neg' as const })),
      { label: 'Salário líquido', value: formatBRL(r.net), strong: true, tone: 'pos' },
    ];
    showResult('resultado', r.net, `por mês, de ${formatBRL(r.gross)} bruto`, rows);
    document.getElementById('table-year')!.textContent = String(r.tableYear);
    const fb = document.getElementById('table-fallback')!;
    fb.hidden = !r.fallback;
    fb.textContent = ` Tabela de ${new Date().getUTCFullYear()} ainda não publicada; usando a de ${r.tableYear}.`;
  }

  // Errors appear only after the field was left once (blur), then follow the input live.
  const next = new Set([...errors.keys()].filter((id) => touched.has(id)));
  shown.forEach((id) => { if (!next.has(id)) setFieldError(id, null); });
  next.forEach((id) => setFieldError(id, errors.get(id)!));
  shown = next;
}

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', update);
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text]')) { touched.add(t.id); update(); }
});
update();

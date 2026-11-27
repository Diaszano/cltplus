import { calcNetSalary, type Item } from '../lib/net-salary';
import { formatBRL, parseBRL, parseHours } from '../lib/money';
import { formatField, readItems, showResult, signedBRL, syncErrors, todayISO, updateTableNote, type ResultRow } from './form';

const form = document.getElementById('net-form') as HTMLFormElement;
const salaryInput = document.getElementById('salario') as HTMLInputElement;
const depInput = document.getElementById('dependentes') as HTMLInputElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_SALARY = 'Informe o salário base para calcular.';
const MSG_AMOUNT = 'Informe um valor válido, como 150,00.';
const MSG_HOURS = 'Informe as horas, como 10, 10,5 ou 10:30.';
const MSG_HOURS_MAX = 'Informe até 744 horas no mês.';
const MSG_PERCENT_MAX = 'Informe uma porcentagem de 0 a 100%.';
const MSG_DEPENDENTS = 'Informe um número inteiro, como 0, 1 ou 2.';
const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function toItems(listId: string, errors: Map<string, string>) {
  return readItems(listId).map((r) => {
    const amount = r.raw.trim() === '' ? 0 : (r.mode === 'hours' ? parseHours(r.raw) : parseBRL(r.raw));
    if (amount === null) errors.set(r.inputId, r.mode === 'hours' ? MSG_HOURS : MSG_AMOUNT);
    else if (r.mode === 'hours' && amount > 744) errors.set(r.inputId, MSG_HOURS_MAX);
    else if (listId === 'descontos' && r.mode === 'percent' && r.kind !== 'transport' && amount > 100) {
      errors.set(r.inputId, MSG_PERCENT_MAX);
    }
    return {
      inputId: r.inputId,
      item: {
        name: r.name,
        mode: r.mode,
        amount: amount ?? 0,
        kind: r.kind as Item['kind'],
        overtimeRate: r.overtimeRate,
        bonusType: r.bonusType,
      },
    };
  });
}

function update() {
  const year = Number(todayISO().slice(0, 4));
  const errors = new Map<string, string>();
  const base = parseBRL(salaryInput.value);
  if (base === null || base <= 0) errors.set(salaryInput.id, MSG_SALARY);
  const dep = depInput.value.trim() === '' ? 0 : parseBRL(depInput.value);
  if (dep === null || !Number.isInteger(dep)) errors.set(depInput.id, MSG_DEPENDENTS);
  const earnings = toItems('ganhos', errors);
  const deductions = toItems('descontos', errors);

  if (errors.size) {
    // "Corrija…" only makes sense once a marked field is actually visible.
    const visible = [...errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !errors.has(salaryInput.id) && visible ? MSG_FIX : undefined);
  } else {
    const r = calcNetSalary({
      baseSalary: base!, earnings: earnings.map((e) => e.item), deductions: deductions.map((d) => d.item),
      dependents: dep!, year,
    });
    Object.entries(r.errors).forEach(([idx, msg]) => errors.set(deductions[Number(idx)].inputId, msg));
    const rate = r.inssBase > 0 ? ((r.inss / r.inssBase) * 100).toFixed(1).replace('.', ',') : '0,0';
    const rule = `regra de ${r.tableYear}`;
    const irSub = r.irrfBase <= 5000 ? `Isento até R$ 5.000 (${rule})`
      : r.irrfBase <= 7350 ? (r.irrf === 0 ? `Zerado pela redução da ${rule}` : `Já com a redução da ${rule}`) : undefined;
    const taxableEarnings = r.earnings.filter((e) => !e.exempt);
    const exemptEarnings = r.earnings.filter((e) => e.exempt);
    const deductionSub = (kind?: Item['kind']) =>
      kind === 'alimony' ? 'Abate da base do IR' : kind === 'absence' ? 'Reduz base do INSS e do IR' : undefined;
    const rows: ResultRow[] = [
      { label: 'Salário base', value: formatBRL(base!) },
      ...taxableEarnings.map((e) => ({ label: e.name, value: signedBRL(e.value, '+'), sub: e.detail, tone: 'pos' as const })),
      { label: 'Total bruto', value: formatBRL(r.gross), strong: true, sub: r.exemptTotal > 0 ? 'Base tributável (sem auxílios isentos)' : undefined },
      { label: 'INSS', value: signedBRL(r.inss, '-'), sub: r.inssBase !== r.gross ? `Alíquota efetiva ${rate}% sobre ${formatBRL(r.inssBase)}` : `Alíquota efetiva ${rate}%` },
      { label: 'Imposto de Renda', value: signedBRL(r.irrf, '-'), sub: irSub },
      ...r.deductions.map((d, idx) => ({ label: d.name, value: signedBRL(d.value, '-'), sub: deductionSub(deductions[idx].item.kind), tone: 'neg' as const })),
      ...exemptEarnings.map((e) => ({ label: e.name, value: signedBRL(e.value, '+'), sub: e.detail, tone: 'pos' as const })),
      { label: 'Salário líquido', value: formatBRL(r.net), strong: true, tone: 'pos' },
    ];
    const resultSub = r.exemptTotal > 0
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
  if (t.matches('input[type=text]')) { formatField(t); touched.add(t.id); update(); }
});
form.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.matches('input[type=text]')) { formatField(t); touched.add(t.id); update(); }
});
update();

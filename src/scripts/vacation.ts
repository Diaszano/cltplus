import { calcVacation } from '../lib/vacation';
import { formatBRL, parseBRL } from '../lib/money';
import { setFieldError, showResult, signedBRL, updateTableNote, type ResultRow } from './form';

const form = document.getElementById('vac-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [salary, days, sold, extras, deps] = ['salario', 'dias', 'vendidos', 'adicionais', 'dependentes'].map(el);
const link = document.getElementById('month-link') as HTMLAnchorElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_SALARY = 'Informe o salário bruto para calcular.';
const MSG_AMOUNT = 'Informe um valor válido, como 150,00.';
const MSG_INT = 'Informe um número inteiro de dias.';
const MSG_DEPENDENTS = 'Informe um número inteiro, como 0, 1 ou 2.';
const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

/** Empty counts as 0; otherwise a finite number >= 0 (parseBRL already rejects junk). */
function num(input: HTMLInputElement, integer: boolean, msg: string, errors: Map<string, string>): number | null {
  const v = input.value.trim() === '' ? 0 : parseBRL(input.value);
  if (v === null || v < 0 || (integer && !Number.isInteger(v))) { errors.set(input.id, msg); return null; }
  return v;
}

function update() {
  const year = new Date().getUTCFullYear();
  const errors = new Map<string, string>();
  const base = parseBRL(salary.value);
  if (base === null || base <= 0) errors.set(salary.id, MSG_SALARY);
  const d = num(days, true, MSG_INT, errors);
  const s = num(sold, true, MSG_INT, errors);
  const x = num(extras, false, MSG_AMOUNT, errors);
  const dep = num(deps, true, MSG_DEPENDENTS, errors);

  const params = new URLSearchParams();
  if (!errors.has(salary.id)) params.set('salario', String(base));
  if (d !== null) params.set('dias', String(d));
  if (s !== null) params.set('vendidos', String(s));
  link.href = '/salario-mes-ferias' + (errors.size ? '' : `?${params}`);

  if (errors.size) {
    const visible = [...errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !errors.has(salary.id) && visible ? MSG_FIX : undefined);
  } else {
    const r = calcVacation({ salary: base!, days: d!, soldDays: s!, averageExtras: x!, dependents: dep!, year });
    if (r.errors.days) errors.set(days.id, r.errors.days);
    if (r.errors.soldDays) errors.set(sold.id, r.errors.soldDays);
    if (errors.size) {
      showResult('resultado', null, [...errors.keys()].some((id) => touched.has(id)) ? MSG_FIX : undefined);
    } else {
      const rows: ResultRow[] = [
        { label: `Férias (${d} dias)`, value: formatBRL(r.vacationPay) },
        { label: '1/3 constitucional', value: formatBRL(r.third) },
        { label: 'Total bruto', value: formatBRL(r.gross), strong: true },
        { label: 'INSS', value: signedBRL(r.inss, '-') },
        { label: 'Imposto de Renda', value: signedBRL(r.irrf, '-'), sub: 'Calculado separado do salário do mês' },
      ];
      if (s! > 0) rows.push(
        { label: `Abono (${s} dias vendidos)`, value: signedBRL(r.allowance, '+'), sub: 'Sem INSS e sem IR', tone: 'pos' },
        { label: '1/3 do abono', value: signedBRL(r.allowanceThird, '+'), sub: 'Sem INSS e sem IR', tone: 'pos' },
      );
      rows.push({ label: 'Férias líquidas', value: formatBRL(r.totalNet), strong: true, tone: 'pos' });
      showResult('resultado', r.totalNet, 'até 2 dias antes de começar as férias', rows);
      updateTableNote(r.tableYear, r.fallback, year);
    }
  }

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

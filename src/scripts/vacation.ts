import { calcVacation } from '../lib/vacation';
import { formatBRL, parseBRL } from '../lib/money';
import { formatField, num, showResult, signedBRL, syncErrors, todayISO, updateTableNote, type ResultRow } from './form';

const form = document.getElementById('vac-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [salary, days, sold, extras, deps, alimony, thirteenth] =
  ['salario', 'dias', 'vendidos', 'adicionais', 'dependentes', 'pensao', 'decimo'].map(el);
const link = document.getElementById('month-link') as HTMLAnchorElement;
const touched = new Set<string>();
let shown = new Set<string>();

const MSG_SALARY = 'Informe o salário bruto para calcular.';
const MSG_AMOUNT = 'Informe um valor válido, como 150,00.';
const MSG_INT = 'Informe um número inteiro de dias.';
const MSG_DEPENDENTS = 'Informe um número inteiro, como 0, 1 ou 2.';
const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function update() {
  const year = Number(todayISO().slice(0, 4));
  const errors = new Map<string, string>();
  const base = parseBRL(salary.value);
  if (base === null || base <= 0) errors.set(salary.id, MSG_SALARY);
  const d = num(days, true, MSG_INT, errors);
  const s = num(sold, true, MSG_INT, errors);
  const x = num(extras, false, MSG_AMOUNT, errors);
  const dep = num(deps, true, MSG_DEPENDENTS, errors);
  const alim = num(alimony, false, MSG_AMOUNT, errors);

  const params = new URLSearchParams();
  if (!errors.has(salary.id)) params.set('salario', String(base));
  if (d !== null) params.set('dias', String(d));
  if (s !== null) params.set('vendidos', String(s));
  if (dep !== null) params.set('dependentes', String(dep));
  if (x !== null) params.set('adicionais', String(x));
  if (alim !== null && alim > 0) params.set('pensao', String(alim));
  if (thirteenth.checked) params.set('decimo', '1');
  link.href = '/salario-mes-ferias' + (errors.size ? '' : `?${params}`);

  if (errors.size) {
    const visible = [...errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !errors.has(salary.id) && visible ? MSG_FIX : undefined);
  } else {
    const r = calcVacation({
      salary: base!,
      days: d!,
      soldDays: s!,
      averageExtras: x!,
      dependents: dep!,
      alimony: alim!,
      advanceThirteenth: thirteenth.checked,
      year,
    });
    if (r.errors.days) errors.set(days.id, r.errors.days);
    if (r.errors.soldDays) errors.set(sold.id, r.errors.soldDays);
    if (errors.size) {
      showResult('resultado', null, [...errors.keys()].some((id) => touched.has(id)) ? MSG_FIX : undefined);
    } else {
      const rate = r.gross > 0 ? ((r.inss / r.gross) * 100).toFixed(1).replace('.', ',') : '0,0';
      const rule = `regra de ${r.tableYear}`;
      const irSub = r.irrfBase <= 5000
        ? `Isento até R$ 5.000 (${rule}) · separado do salário`
        : r.irrfBase <= 7350
          ? `${r.irrf === 0 ? 'Zerado pela redução' : 'Com redução'} da ${rule} · separado do salário`
          : `Calculado separado do salário (${r.irrfMethod === 'simplified' ? 'desconto simplificado' : 'deduções legais'})`;
      const rows: ResultRow[] = [
        { label: `Férias (${d} dias)`, value: formatBRL(r.vacationPay) },
        { label: '1/3 constitucional', value: formatBRL(r.third) },
        { label: 'Total bruto', value: formatBRL(r.gross), strong: true },
        { label: 'INSS', value: signedBRL(r.inss, '-'), sub: `Alíquota efetiva ${rate}%` },
        { label: 'Imposto de Renda', value: signedBRL(r.irrf, '-'), sub: irSub },
      ];
      if (r.alimony > 0) rows.push({ label: 'Pensão alimentícia', value: signedBRL(r.alimony, '-'), sub: 'Abate da base do IR', tone: 'neg' });
      if (s! > 0) rows.push(
        { label: `Abono (${s} dias vendidos)`, value: signedBRL(r.allowance, '+'), sub: 'Isento de INSS e IR', tone: 'pos' },
        { label: '1/3 do abono', value: signedBRL(r.allowanceThird, '+'), sub: 'Isento de INSS · entra no IR (SC Cosit 209/2021)', tone: 'pos' },
      );
      if (r.thirteenthAdvance > 0) rows.push(
        { label: 'Adiantamento 13º (1ª parcela)', value: signedBRL(r.thirteenthAdvance, '+'), sub: 'Sem INSS e sem IR nesta parcela', tone: 'pos' },
      );
      rows.push({ label: 'Férias líquidas', value: formatBRL(r.totalNet), strong: true, tone: 'pos' });
      showResult('resultado', r.totalNet, 'até 2 dias antes de começar as férias', rows);
      updateTableNote(r.tableYear, r.fallback, year);
    }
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

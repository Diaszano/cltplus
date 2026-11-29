import {
  annualClt,
  annualPj,
  equivalentClt,
  equivalentPj,
  maxMonthlyAmount,
  packageValue,
} from '../lib/clt-pj';
import { formatBRL, parseBRL, round2 } from '../lib/money';
import { formatField, syncErrors, todayISO } from './form';
import { initFormPersistence, restoreForm } from './persist';
import { missingTaxRules } from './tax-period';

const form = document.querySelector<HTMLFormElement>('#clt-pj-form')!;
const field = (id: string) => form.querySelector<HTMLInputElement>('#' + id)!;
const status = document.querySelector<HTMLElement>('#clt-pj-status')!;
const headline = document.querySelector<HTMLElement>('#clt-pj-equivalent')!;
const difference = document.querySelector<HTMLElement>('#clt-pj-difference')!;
const result = document.querySelector<HTMLElement>('#clt-pj-result')!;
const body = result.querySelector('tbody')!;
const key = 'cltplus:form:clt-pj:v1';
const touched = new Set<string>();
let shown = new Set<string>();

function update() {
  const mode = field('clt-pj-mode').value;
  const cltSalary = form.querySelector<HTMLElement>('[data-clt-salary]')!;
  const pjInvoice = form.querySelector<HTMLElement>('[data-pj-invoice]')!;
  field('clt-salary').disabled = cltSalary.hidden = mode === 'clt';
  field('pj-invoice').disabled = pjInvoice.hidden = mode === 'pj';
  const includeFgts = field('clt-pj-fgts').checked;
  const errors = new Map<string, string>();

  function read(id: string, min = 0, max = maxMonthlyAmount, integer = false, required = false) {
    const input = field(id);
    if (input.disabled) return 0;
    const raw = input.value.trim();
    const parsed = raw || required ? parseBRL(raw) : 0;
    if (
      parsed === null ||
      parsed < min ||
      parsed > max ||
      (integer ? !Number.isInteger(parsed) : parsed !== round2(parsed))
    ) {
      errors.set(
        id,
        `Informe um valor de ${min.toLocaleString('pt-BR')} a ${max.toLocaleString('pt-BR')}${integer ? ' (inteiro)' : ', com até duas casas decimais'}.`,
      );
      return 0;
    }
    return parsed;
  }

  const year = read('clt-pj-year', 1900, 9999, true);
  const clt = {
    salary: read('clt-salary', 0.01),
    benefits: read('clt-benefits'),
    benefitMonths: Number(field('clt-benefit-months').value),
    deductions: read('clt-deductions'),
    dependents: read('clt-dependents', 0, 100, true),
  };
  const pj = {
    invoice: read('pj-invoice', 0.01),
    months: read('pj-months', 1, 12, true),
    rate: read('pj-rate', 0, 100, false, true),
    costs: read('pj-costs'),
    charges: read('pj-charges'),
    benefits: read('pj-benefits'),
  };
  shown = syncErrors(errors, touched, shown);

  status.hidden = false;
  headline.hidden = difference.hidden = result.hidden = true;
  body.replaceChildren();
  if (errors.size) {
    status.textContent = 'Preencha os campos obrigatórios com valores válidos para calcular.';
    return;
  }

  const cltReference = annualClt(clt, year);
  if (!cltReference) {
    status.textContent = missingTaxRules;
    return;
  }
  const pjReference = annualPj(pj);
  let cltAnnual = cltReference;
  let pjAnnual = pjReference;
  if (mode === 'pj') {
    const invoice = equivalentPj(pj, packageValue(cltReference, includeFgts));
    if (invoice === null) {
      status.textContent =
        'Nenhum valor de nota na faixa simulada atinge o pacote CLT (até R$ 1 milhão por mês).';
      return;
    }
    pjAnnual = annualPj({ ...pj, invoice });
    headline.textContent = `${formatBRL(invoice)} por mês faturado como PJ`;
  }
  if (mode === 'clt') {
    const salary = equivalentClt(clt, year, packageValue(pjReference, false), includeFgts);
    if (salary === null) {
      status.textContent =
        'Nenhum salário na faixa simulada atinge o pacote PJ (até R$ 1 milhão por mês).';
      return;
    }
    cltAnnual = annualClt({ ...clt, salary }, year)!;
    headline.textContent = `${formatBRL(salary)} de salário bruto mensal CLT`;
  }

  const cltTotal = packageValue(cltAnnual, includeFgts);
  const pjTotal = packageValue(pjAnnual, false);
  const delta = round2(pjTotal - cltTotal);
  difference.textContent =
    delta === 0
      ? 'Os pacotes anuais têm o mesmo valor.'
      : `${delta > 0 ? 'PJ' : 'CLT'} fica ${formatBRL(Math.abs(delta))} acima no ano (${formatBRL(Math.abs(delta) / 12)} por mês civil).`;
  difference.textContent += ` Base da comparação: líquido + benefícios${includeFgts ? ' + FGTS' : ''}. PJ fatura ${pj.months} meses.`;
  const rows: [string, number | null, number | null][] = [
    ['11 salários líquidos', cltAnnual.regularNet, null],
    ['Férias líquidas com 1/3', cltAnnual.vacationNet, null],
    ['13º líquido', cltAnnual.thirteenthNet, null],
    ['Outros descontos CLT', -cltAnnual.deductions, null],
    ['Receita faturada', null, pjAnnual.revenue],
    ['Imposto sobre faturamento', null, -pjAnnual.tax],
    ['Custos fixos', null, -pjAnnual.costs],
    ['Tributos pessoais do pró-labore', null, -pjAnnual.charges],
    ['Dinheiro disponível', cltAnnual.cash, pjAnnual.cash],
    ['Benefícios', cltAnnual.benefits, pjAnnual.benefits],
    ['FGTS', cltAnnual.fgts, null],
    ['Pacote anual comparado', cltTotal, pjTotal],
    ['Líquido médio por mês civil', cltAnnual.cash / 12, pjAnnual.cash / 12],
    ['Pacote médio por mês civil', cltTotal / 12, pjTotal / 12],
  ];
  for (const [label, a, b] of rows) {
    const row = body.insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = label;
    row.append(heading);
    for (const value of [a, b])
      row.insertCell().textContent = value === null ? '—' : formatBRL(value || 0);
  }
  status.hidden = true;
  headline.hidden = mode === 'compare';
  difference.hidden = result.hidden = false;
}

restoreForm(form, key);
field('clt-pj-year').value ||= todayISO().slice(0, 4);
initFormPersistence(form, key);
form.addEventListener('input', update);
form.addEventListener('change', update);
form.addEventListener('focusout', ({ target }) => {
  if (!(target instanceof HTMLInputElement) || !target.dataset.format) return;
  touched.add(target.id);
  // Leave precision errors visible instead of silently rounding invalid values on blur.
  update();
  if (!shown.has(target.id)) formatField(target);
});
form.addEventListener('submit', (event) => event.preventDefault());
update();

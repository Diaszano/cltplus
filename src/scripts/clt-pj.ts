import {
  annualClt,
  annualPj,
  annualTaxPeriod,
  equivalentClt,
  equivalentPj,
  maxMonthlyAmount,
  packageValue,
} from '../lib/clt-pj';
import { formatBRL, formatDecimalInput, parseBRL, round2 } from '../lib/money';
import { SIMPLES_ESTIMATE_LIMIT, simplesEffectiveRate, type SimplesAnnex } from '../lib/simples';
import { openDetailsFor } from './disclosure';
import { estimateText, formatField, syncErrors, todayISO } from './form';
import { initFormPersistence, restoreForm } from './persist';
import { missingTaxRules } from './tax-period';
import { hasOfficialRules, tablesFor } from '../lib/tables';

const form = document.querySelector<HTMLFormElement>('#clt-pj-form')!;
const field = (id: string) => form.querySelector<HTMLInputElement>('#' + id)!;
const status = document.querySelector<HTMLElement>('#clt-pj-status')!;
const lead = document.querySelector<HTMLElement>('#clt-pj-lead')!;
const estimate = document.querySelector<HTMLElement>('#clt-pj-estimate')!;
const amountRow = document.querySelector<HTMLElement>('#clt-pj-amount-row')!;
const amount = document.querySelector<HTMLElement>('#clt-pj-amount')!;
const unit = document.querySelector<HTMLElement>('#clt-pj-unit')!;
const sub = document.querySelector<HTMLElement>('#clt-pj-sub')!;
const versus = document.querySelector<HTMLElement>('#clt-pj-versus')!;
const tiles = {
  clt: document.querySelector<HTMLElement>('#clt-pj-tile-clt')!,
  pj: document.querySelector<HTMLElement>('#clt-pj-tile-pj')!,
};
const basis = document.querySelector<HTMLElement>('#clt-pj-basis')!;
const modeHint = document.querySelector<HTMLElement>('#clt-pj-mode-hint')!;
const result = document.querySelector<HTMLElement>('#clt-pj-result')!;
const body = result.querySelector('tbody')!;
const simplesStatus = document.querySelector<HTMLElement>('#pj-simples-status')!;
const simplesButtons = {
  III: document.querySelector<HTMLButtonElement>('#pj-simples-iii')!,
  V: document.querySelector<HTMLButtonElement>('#pj-simples-v')!,
};
const simplesRates: Record<SimplesAnnex, number | null> = { III: null, V: null };
const modeHints: Record<string, string> = {
  compare: 'Preencha as duas propostas. O site mostra qual rende mais no ano.',
  pj: 'Preencha a proposta CLT e os dados do PJ, menos o valor da nota. O site calcula quanto você precisa faturar por mês para ficar igual ao CLT.',
  clt: 'Preencha a proposta PJ e os dados do CLT, menos o salário. O site calcula qual salário CLT equivale ao PJ.',
};
const key = 'cltplus:form:clt-pj:v1';
const touched = new Set<string>();
let shown = new Set<string>();

/** Estimates the company's Simples Nacional rate from the invoice and billed months. */
function showSimples(mode: string) {
  const invoice = parseBRL(field('pj-invoice').value.trim());
  const months = parseBRL(field('pj-months').value.trim());
  const revenue = invoice !== null && months !== null ? invoice * months : 0;
  for (const annex of ['III', 'V'] as const) {
    const rate = mode === 'pj' ? null : simplesEffectiveRate(revenue, annex);
    simplesRates[annex] = rate;
    simplesButtons[annex].hidden = rate === null;
    simplesButtons[annex].textContent = `Usar ${formatDecimalInput(rate ?? 0)}% (Anexo ${annex})`;
  }
  simplesStatus.textContent =
    mode === 'pj'
      ? 'Neste modo o valor da nota é o resultado, então não dá para estimar o imposto a partir dele. Para estimar, troque a pergunta para “Qual proposta vale mais?” e informe um valor de nota aproximado.'
      : !revenue
        ? 'Informe o valor da nota para ver a estimativa.'
        : revenue > SIMPLES_ESTIMATE_LIMIT
          ? `Com ${formatBRL(revenue)} faturados no ano, a estimativa passa do limite de ${formatBRL(SIMPLES_ESTIMATE_LIMIT)}. Consulte o seu contador.`
          : `Faturamento estimado no ano: ${formatBRL(revenue)}.`;
}

function update() {
  const mode = field('clt-pj-mode').value;
  modeHint.textContent = modeHints[mode] ?? '';
  showSimples(mode);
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
  openDetailsFor(errors.keys());

  status.hidden = false;
  for (const el of [estimate, lead, amountRow, sub, versus, basis, result]) el.hidden = true;
  body.replaceChildren();
  if (errors.size) {
    status.textContent =
      'Preencha os campos obrigatórios com valores válidos para ver o resultado.';
    return;
  }

  const cltReference = annualClt(clt, year);
  if (!cltReference) {
    status.textContent = missingTaxRules;
    return;
  }
  const annualPeriod = annualTaxPeriod(year);
  if (!hasOfficialRules(annualPeriod)) {
    estimate.hidden = false;
    estimate.textContent = estimateText(tablesFor(year).tables.year);
  }
  const pjReference = annualPj(pj);
  let cltAnnual = cltReference;
  let pjAnnual = pjReference;
  let verdict = { lead: '', amount: '', unit: '' };
  if (mode === 'pj') {
    const invoice = equivalentPj(pj, packageValue(cltReference, includeFgts));
    if (invoice === null) {
      status.textContent =
        'Nenhum valor de nota na faixa simulada atinge o pacote CLT (até R$ 1 milhão por mês).';
      return;
    }
    pjAnnual = annualPj({ ...pj, invoice });
    verdict = {
      lead: 'Para empatar com o CLT, você precisa faturar',
      amount: formatBRL(invoice),
      unit: 'por mês como PJ',
    };
  }
  if (mode === 'clt') {
    const salary = equivalentClt(clt, year, packageValue(pjReference, false), includeFgts);
    if (salary === null) {
      status.textContent =
        'Nenhum salário na faixa simulada atinge o pacote PJ (até R$ 1 milhão por mês).';
      return;
    }
    cltAnnual = annualClt({ ...clt, salary }, year)!;
    verdict = {
      lead: 'Para empatar com o PJ, o salário bruto CLT precisa ser de',
      amount: formatBRL(salary),
      unit: 'por mês',
    };
  }

  const cltTotal = packageValue(cltAnnual, includeFgts);
  const pjTotal = packageValue(pjAnnual, false);
  const delta = round2(pjTotal - cltTotal);
  const winner = delta > 0 ? 'pj' : delta < 0 ? 'clt' : null;
  if (mode === 'compare') {
    verdict = winner
      ? {
          lead: `O ${winner === 'pj' ? 'PJ' : 'CLT'} rende mais`,
          amount: formatBRL(Math.abs(delta)),
          unit: 'a mais por ano',
        }
      : { lead: 'Os dois pacotes valem o mesmo no ano', amount: '', unit: '' };
  }
  lead.textContent = verdict.lead;
  amount.textContent = verdict.amount;
  unit.textContent = verdict.unit;
  amountRow.hidden = !verdict.amount;
  sub.textContent =
    mode !== 'compare'
      ? `Os dois pacotes ficam ${delta === 0 ? 'iguais' : 'praticamente iguais'} no ano.`
      : winner
        ? `cerca de ${formatBRL(Math.abs(delta) / 12)} por mês`
        : '';
  sub.hidden = !sub.textContent;
  for (const [side, total] of [
    ['clt', cltTotal],
    ['pj', pjTotal],
  ] as const) {
    tiles[side].querySelector('.versus__value')!.textContent = formatBRL(total / 12);
    tiles[side].classList.toggle('is-winner', mode === 'compare' && winner === side);
  }
  basis.textContent = `Conta: líquido + benefícios${includeFgts ? ' + FGTS' : ''}. O PJ fatura ${pj.months} meses.`;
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
  lead.hidden = versus.hidden = basis.hidden = result.hidden = false;
}

for (const annex of ['III', 'V'] as const) {
  simplesButtons[annex].addEventListener('click', () => {
    const rate = simplesRates[annex];
    if (rate === null) return;
    const input = field('pj-rate');
    input.value = formatDecimalInput(rate);
    touched.add('pj-rate');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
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

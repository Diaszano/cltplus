import { formatBRL, parseBRL } from '../lib/money';
import { compareOffers, type Offer } from '../lib/offers';
import { hasOfficialRules, tablesFor } from '../lib/tables';
import { MSG_AMOUNT, MSG_DEPENDENTS, MSG_VACATION_SALARY } from '../lib/validation';
import { openDetailsFor } from './disclosure';
import { estimateText, formatField, syncErrors } from './form';
import { initFormPersistence, restoreForm, saveForm } from './persist';
import { initTaxPeriod, missingTaxRules, readTaxPeriod, showTaxSources } from './tax-period';

const form = document.querySelector<HTMLFormElement>('#offer-form')!;
const results = document.querySelector<HTMLElement>('#offer-results')!;
const body = results.querySelector('tbody')!;
const status = document.querySelector<HTMLElement>('#offer-status')!;
const estimate = document.querySelector<HTMLElement>('#offer-estimate')!;
const lead = document.querySelector<HTMLElement>('#offer-lead')!;
const amountRow = document.querySelector<HTMLElement>('#offer-amount-row')!;
const amount = document.querySelector<HTMLElement>('#offer-amount')!;
const tiles = {
  A: document.querySelector<HTMLElement>('#offer-tile-a')!,
  B: document.querySelector<HTMLElement>('#offer-tile-b')!,
};
const storageKey = 'cltplus:form:comparar-propostas:v1';
const keys = ['salary', 'benefits', 'deductions', 'dependents'] as const;
const touched = new Set<string>();
let shown = new Set<string>();

function field(key: keyof Offer, side: 'A' | 'B') {
  return form.elements.namedItem(`${key}-${side}`) as HTMLInputElement;
}

function readOffer(side: 'A' | 'B', errors: Map<string, string>) {
  const offer: Offer = { salary: 0, benefits: 0, deductions: 0, dependents: 0 };
  for (const key of keys) {
    const input = field(key, side);
    const value = parseBRL(input.value.trim() || '0');
    if (value === null || !Number.isFinite(value)) {
      errors.set(input.id, key === 'dependents' ? MSG_DEPENDENTS : MSG_AMOUNT);
    } else if (key === 'salary' && value <= 0) {
      errors.set(input.id, MSG_VACATION_SALARY);
    } else if (key === 'dependents' && !Number.isInteger(value)) {
      errors.set(input.id, MSG_DEPENDENTS);
    } else {
      offer[key] = value;
    }
  }
  return offer;
}

function update() {
  const errors = new Map<string, string>();
  const a = readOffer('A', errors);
  const b = readOffer('B', errors);
  const period = readTaxPeriod(form);
  showTaxSources([period]);
  shown = syncErrors(errors, touched, shown);
  openDetailsFor(errors.keys());
  const rows = errors.size ? null : compareOffers(a, b, period);
  results.hidden = rows === null;
  status.hidden = rows !== null;
  body.replaceChildren();
  if (!rows) {
    status.textContent = errors.size
      ? 'Preencha os campos das duas propostas com valores válidos para comparar.'
      : missingTaxRules;
    return;
  }

  const estimated = !hasOfficialRules(period);
  estimate.hidden = !estimated;
  estimate.textContent = estimated
    ? estimateText(tablesFor(Number(period.paidOn.slice(0, 4))).tables.year)
    : '';

  const total = rows.at(-1)!;
  const winner = total.difference > 0 ? 'B' : total.difference < 0 ? 'A' : null;
  lead.textContent = winner
    ? `A proposta ${winner} deixa mais dinheiro`
    : 'As duas propostas deixam o mesmo valor por mês';
  amount.textContent = formatBRL(Math.abs(total.difference));
  amountRow.hidden = !winner;
  for (const [side, value] of [
    ['A', total.a],
    ['B', total.b],
  ] as const) {
    tiles[side].querySelector('.versus__value')!.textContent = formatBRL(value);
    tiles[side].classList.toggle('is-winner', winner === side);
  }

  for (const row of rows) {
    const tr = body.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = row.label;
    tr.append(label);
    tr.insertCell().textContent = formatBRL(row.a);
    tr.insertCell().textContent = formatBRL(row.b);
    tr.insertCell().textContent = (row.difference > 0 ? '+' : '') + formatBRL(row.difference);
  }
}

form.querySelector('#clone-offer')!.addEventListener('click', () => {
  for (const key of keys) field(key, 'B').value = field(key, 'A').value;
  saveForm(form, storageKey);
  update();
  field('salary', 'B').focus();
});

restoreForm(form, storageKey);
initTaxPeriod(form);
initFormPersistence(form, storageKey);
form.addEventListener('input', update);
form.addEventListener('change', update);
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('focusout', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.dataset.format) {
    touched.add(event.target.id);
    formatField(event.target);
    update();
  }
});
update();

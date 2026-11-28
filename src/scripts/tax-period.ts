import { rulesFor, type TaxPeriod } from '../lib/tables';
import { todayISO } from './form';

export const missingTaxRules = 'Sem tabela oficial cadastrada para o período informado.';

export function readTaxPeriod(form: HTMLFormElement) {
  const competence = form.querySelector<HTMLInputElement>('[name="tax-competence"]')!;
  const paidOn = form.querySelector<HTMLInputElement>('[name="tax-payment"]')!;
  return { competence: competence.value, paidOn: paidOn.value };
}

export function initTaxPeriod(form: HTMLFormElement) {
  const date = todayISO();
  form.querySelector<HTMLInputElement>('[name="tax-competence"]')!.value ||= date.slice(0, 7);
  form.querySelector<HTMLInputElement>('[name="tax-payment"]')!.value ||= date;
}

export function showTaxSources(periods: TaxPeriod[]): void;
export function showTaxSources(competence: string, paidOn: string): void;
export function showTaxSources(periods: TaxPeriod[] | string, paidOn?: string) {
  const slot = document.querySelector('[data-tax-sources]');
  if (!slot) return;
  const dates = typeof periods === 'string' ? [{ competence: periods, paidOn: paidOn! }] : periods;
  const listed = new Set<string>();
  slot.replaceChildren();
  for (const period of dates) {
    const { inss, irrf } = rulesFor(period.competence, period.paidOn);
    for (const [label, rule] of [
      ['INSS', inss],
      ['IRRF', irrf],
    ] as const) {
      if (!rule) continue;
      const key = label + rule.from + rule.source;
      if (listed.has(key)) continue;
      listed.add(key);
      const link = document.createElement('a');
      link.href = rule.source;
      const [year, month, day] = rule.from.split('-');
      link.textContent = `${label} desde ${day}/${month}/${year}`;
      slot.append(' ', link, '.');
    }
  }
}

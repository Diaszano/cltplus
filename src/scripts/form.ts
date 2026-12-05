import { formatBRL, formatInputValue, type InputFormat } from '../lib/money';
import type { RawItem } from '../lib/validation';

export type { RawItem };

export function formatField(input: HTMLInputElement): void {
  const format = input.dataset.format as InputFormat | undefined;
  if (!format) return;
  const emptyMode = input.dataset.emptyZero === 'true' ? 'zero' : 'keep';
  input.value = formatInputValue(input.value, format, emptyMode);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The visitor's LOCAL date as YYYY-MM-DD (toISOString would give the UTC day). */
export const todayISO = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Errors appear only after the field was left once (blur), then follow the input live. Returns the new shown set. */
export function syncErrors(
  errors: Map<string, string>,
  touched: Set<string>,
  shown: Set<string>,
): Set<string> {
  const next = new Set([...errors.keys()].filter((id) => touched.has(id)));
  shown.forEach((id) => {
    if (!next.has(id)) setFieldError(id, null);
  });
  next.forEach((id) => setFieldError(id, errors.get(id)!));
  return next;
}

// Lucide circle-alert, same paths as Icon.astro
const ALERT_ICON =
  '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';

/** Shows (msg) or clears (null) the error of the field whose input has this id. Expects `<p id="<id>-msg">` inside a `.field`. */
export function setFieldError(id: string, msg: string | null): void {
  const input = document.getElementById(id);
  const p = document.getElementById(`${id}-msg`);
  if (!input || !p) return;
  input.closest('.field')?.classList.toggle('field--error', !!msg);
  if (msg) {
    input.setAttribute('aria-invalid', 'true');
    p.className = 'field__error';
    p.innerHTML = ALERT_ICON;
    p.append(msg);
  } else {
    input.removeAttribute('aria-invalid');
    p.className = 'field__hint';
    p.textContent = p.dataset.hint ?? '';
  }
}

/** Formats a money amount with a sign; negatives use the real minus sign "−". */
export function signedBRL(value: number, sign: '+' | '-'): string {
  return `${sign === '-' ? '−' : '+'}\u00A0${formatBRL(value)}`;
}

export type ResultRow = {
  label: string;
  value: string;
  sub?: string;
  tone?: 'pos' | 'neg';
  strong?: boolean;
  calculation?: string[];
  guideHref?: string;
};

/** Updates a ResultCard (and its StickyResult, if any). `value` null shows the empty state. */
export function showResult(
  cardId: string,
  value: number | null,
  sub?: string,
  rows: ResultRow[] = [],
): void {
  const card = document.getElementById(cardId);
  if (!card) return;
  const text = value === null ? 'R$ —' : formatBRL(value);
  const v = card.querySelector<HTMLElement>('[data-result-value]')!;
  v.textContent = text;
  v.classList.toggle('result-value--empty', value === null);
  const s = card.querySelector<HTMLElement>('[data-result-sub]')!;
  s.textContent = sub ?? s.dataset.empty ?? '';
  // an empty result is never presented as an estimate
  if (value === null) card.querySelector('[data-result-estimate]')?.setAttribute('hidden', '');
  card.querySelector('[data-result-rows]')!.replaceChildren(...rows.map(rowEl));
  document.querySelectorAll(`[data-sticky-for="${cardId}"] [data-sticky-value]`).forEach((el) => {
    el.textContent = text;
  });
}

function rowEl(r: ResultRow): HTMLElement {
  const div = document.createElement('div');
  div.className = r.strong ? 'result-row result-row--strong' : 'result-row';
  const dt = document.createElement('dt');
  dt.textContent = r.label;
  const dd = document.createElement('dd');
  dd.textContent = r.value;
  if (r.tone) dd.className = r.tone;
  const nodes: HTMLElement[] = [];
  if (r.sub) {
    const sub = document.createElement('p');
    sub.className = 'result-row__sub';
    sub.textContent = r.sub;
    nodes.push(sub);
  }
  if (r.calculation?.length || r.guideHref) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Como foi calculado?';
    details.append(summary);
    for (const step of r.calculation ?? []) {
      const paragraph = document.createElement('p');
      paragraph.textContent = step;
      details.append(paragraph);
    }
    if (r.guideHref) {
      const link = document.createElement('a');
      link.href = r.guideHref;
      link.textContent = 'Ver regra e fonte';
      details.append(link);
    }
    nodes.push(details);
  }
  div.append(dt, dd, ...nodes);
  return div;
}

/** Shown wherever a value was calculated with the newest tables because the period has none yet. */
export const estimateText = (tableYear: number) =>
  `Sem tabela oficial cadastrada para o período informado: valores estimados com as tabelas de ${tableYear}. Podem mudar quando a tabela oficial for publicada.`;

/** Fills every TableNote on the page with the table year used, plus the fallback sentence when needed. */
export function updateTableNote(
  tableYear: number,
  fallback: boolean,
  _requestedYear: number,
): void {
  document.querySelectorAll('[data-table-year]').forEach((el) => {
    el.textContent = String(tableYear);
  });
  document.querySelectorAll<HTMLElement>('[data-table-fallback]').forEach((el) => {
    el.hidden = !fallback;
    el.textContent = ' Sem cobertura oficial para o período informado.';
  });
  document.querySelectorAll<HTMLElement>('[data-result-estimate]').forEach((el) => {
    el.hidden = !fallback;
    el.textContent = fallback ? estimateText(tableYear) : '';
  });
}

/** "Bônus" -> "Bônus" if free, else "Bônus 2", "Bônus 3"… */
export function uniqueName(existing: string[], base: string): string {
  if (!existing.includes(base)) return base;
  let n = 2;
  while (existing.includes(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

/** Reads the rows of the ItemList with this id. */
export function readItems(listId: string): RawItem[] {
  return [...document.querySelectorAll<HTMLElement>(`#${listId} [data-item]`)].map((li) => {
    const input = li.querySelector<HTMLInputElement>('.input input')!;
    const checked = li.querySelector<HTMLInputElement>(
      '[data-mode-group] input[type=radio]:checked',
    )?.value;
    const mode: RawItem['mode'] =
      li.dataset.modes === 'value-only'
        ? 'value'
        : checked === 'percent' || checked === 'hours' || checked === 'days'
          ? checked
          : 'value';
    const kind = li.dataset.kind ?? 'other';
    const mealBase = li.querySelector<HTMLSelectElement>('[data-meal-base]')?.value;
    const otVal = li.querySelector<HTMLInputElement>(
      '[data-overtime-opts] input[type=radio]:checked',
    )?.value;
    const bonusVal = li.querySelector<HTMLInputElement>(
      '[data-bonus-opts] input[type=radio]:checked',
    )?.value;
    return {
      inputId: input.id,
      name: li.querySelector('[data-item-name]')!.textContent ?? '',
      mode,
      raw: input.value,
      kind,
      mealBase:
        kind === 'meal-review' && (mealBase === 'gross' || mealBase === 'pat')
          ? mealBase
          : undefined,
      benefitCost:
        kind === 'meal' || kind === 'meal-review'
          ? li.querySelector<HTMLInputElement>('[data-benefit-cost]')?.value
          : undefined,
      overtimeRate: kind === 'overtime' ? (otVal === '100' ? 100 : 50) : undefined,
      bonusType: kind === 'bonus' ? (bonusVal === 'premio' ? 'premio' : 'salarial') : undefined,
    };
  });
}

function syncRowUI(li: HTMLElement): void {
  const checked = li.querySelector<HTMLInputElement>(
    '[data-mode-group] input[type=radio]:checked',
  )?.value;
  const mode = li.dataset.modes === 'value-only' ? 'value' : (checked ?? 'value');
  const kind = li.dataset.kind ?? 'other';
  li.querySelector('[data-prefix]')!.textContent =
    mode === 'value' ? 'R$' : mode === 'percent' ? '%' : '';
  li.querySelector('[data-suffix]')!.textContent =
    mode === 'hours' ? 'h' : mode === 'days' ? 'dias' : '';
  const input = li.querySelector<HTMLInputElement>('.input input')!;
  input.dataset.format =
    mode === 'hours'
      ? 'hours'
      : mode === 'days'
        ? 'integer'
        : mode === 'percent'
          ? 'percent'
          : 'money';
  input.placeholder = mode === 'hours' ? 'Ex.: 10 ou 10,5' : mode === 'days' ? 'Ex.: 1 ou 2' : '';
  const otOpts = li.querySelector<HTMLElement>('[data-overtime-opts]');
  if (otOpts) otOpts.hidden = !(kind === 'overtime' && mode === 'hours');
  const bonusOpts = li.querySelector<HTMLElement>('[data-bonus-opts]');
  if (bonusOpts) bonusOpts.hidden = kind !== 'bonus';
  const benefitCostField = li.querySelector<HTMLElement>('[data-benefit-cost-field]');
  const mealBaseField = li.querySelector<HTMLElement>('[data-meal-base-field]');
  const mealBase = li.querySelector<HTMLSelectElement>('[data-meal-base]')?.value;
  if (mealBaseField) mealBaseField.hidden = kind !== 'meal-review' || mode !== 'percent';
  if (benefitCostField) {
    const usesPat = kind === 'meal' || (kind === 'meal-review' && mealBase === 'pat');
    benefitCostField.hidden = mode !== 'percent' || !usesPat;
  }
}

/** Wires add / remove / mode toggle for every ItemList. Changes fire an `input` event on the list so pages recalculate. */
export function initItemLists(): void {
  document.querySelectorAll<HTMLElement>('[data-item-list]').forEach((list) => {
    if (list.dataset.ready) return;
    list.dataset.ready = '1';
    const items = list.querySelector<HTMLElement>('[data-items]')!;
    const tpl = list.querySelector<HTMLTemplateElement>('[data-item-template]')!;
    const addBtn = list.querySelector<HTMLButtonElement>('[data-add]')!;
    const changed = () => list.dispatchEvent(new Event('input', { bubbles: true }));

    const add = (
      base: string,
      opts: { kind: string; modes: string; defaultMode: string; hint: string },
    ) => {
      const names = [...items.querySelectorAll('[data-item-name]')].map(
        (el) => el.textContent ?? '',
      );
      const name = uniqueName(names, base);
      const n = Number(list.dataset.next);
      list.dataset.next = String(n + 1);
      const id = `${list.id}-${n}`;
      const wrap = document.createElement('ul');
      wrap.innerHTML = tpl.innerHTML.replaceAll('__ID__', id);
      const li = wrap.firstElementChild as HTMLElement;
      li.dataset.kind = opts.kind;
      li.dataset.modes = opts.modes;
      li.querySelector('[data-item-name]')!.textContent = name;
      li.querySelector('[data-remove]')!.setAttribute('aria-label', `Remover ${name}`);

      const modeGroup = li.querySelector<HTMLElement>('[data-mode-group]')!;
      modeGroup.setAttribute('aria-label', `Tipo de valor: ${name}`);
      modeGroup.hidden = opts.modes === 'value-only';
      const optAInput = li.querySelector<HTMLInputElement>('[data-opt-a] input')!;
      const optALabel = li.querySelector<HTMLElement>('[data-opt-a] [data-opt-label]')!;
      const optBInput = li.querySelector<HTMLInputElement>('[data-opt-b] input')!;
      const optBLabel = li.querySelector<HTMLElement>('[data-opt-b] [data-opt-label]')!;
      if (opts.modes === 'hours-value') {
        optAInput.value = 'hours';
        optALabel.textContent = 'h';
        optBInput.value = 'value';
        optBLabel.textContent = 'R$';
      } else if (opts.modes === 'days-hours') {
        optAInput.value = 'days';
        optALabel.textContent = 'dias';
        optBInput.value = 'hours';
        optBLabel.textContent = 'h';
      } else {
        optAInput.value = 'value';
        optALabel.textContent = 'R$';
        optBInput.value = 'percent';
        optBLabel.textContent = '%';
      }
      optAInput.checked = opts.defaultMode === optAInput.value || opts.modes === 'value-only';
      optBInput.checked = opts.defaultMode === optBInput.value && opts.modes !== 'value-only';

      li.querySelector('[data-overtime-opts]')?.setAttribute(
        'aria-label',
        `Percentual da hora extra: ${name}`,
      );
      li.querySelector('[data-bonus-opts]')?.setAttribute('aria-label', `Tipo de bônus: ${name}`);

      const msg = li.querySelector<HTMLElement>(`#${id}-msg`)!;
      msg.textContent = opts.hint;
      msg.dataset.hint = opts.hint;

      syncRowUI(li);
      items.append(li);
      li.querySelector<HTMLInputElement>('.input input')!.focus();
      changed();
    };

    addBtn.addEventListener('click', () =>
      add('Outro', {
        kind: 'other',
        modes: 'value-percent',
        defaultMode: 'value',
        hint: list.dataset.defaultHint ?? '',
      }),
    );
    list.querySelectorAll<HTMLElement>('[data-suggest]').forEach((chip) =>
      chip.addEventListener('click', () =>
        add(chip.dataset.suggest!, {
          kind: chip.dataset.kind ?? 'other',
          modes: chip.dataset.modes ?? 'value-percent',
          defaultMode: chip.dataset.defaultMode ?? 'value',
          hint: chip.dataset.hint ?? '',
        }),
      ),
    );
    items.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('[data-remove]');
      if (!btn) return;
      btn.closest('[data-item]')!.remove();
      addBtn.focus();
      changed();
    });
    items.addEventListener('change', (e) => {
      const radio = e.target as HTMLInputElement;
      if (radio.matches('[data-meal-base]')) {
        syncRowUI(radio.closest<HTMLElement>('[data-item]')!);
        changed();
        return;
      }
      if (radio.type !== 'radio') return;
      const li = radio.closest('[data-item]')! as HTMLElement;
      syncRowUI(li);
      const inp = li.querySelector<HTMLInputElement>('.input input');
      if (inp && inp.value.trim() !== '') formatField(inp);
      changed();
    });
  });
}

export function restoreDeductionKind(row: RawItem): string {
  if (
    row.kind === 'other' &&
    row.mode === 'percent' &&
    /^Vale-alimentação(?: \d+)?$/.test(row.name.trim())
  ) {
    return 'meal-review';
  }
  return row.kind;
}

/** Restores saved dynamic rows into an ItemList by matching suggestion chips (or "Outro"). */
export function restoreItemList(listId: string, saved: RawItem[]): void {
  const list = document.getElementById(listId);
  if (!list || !saved.length) return;
  const itemsEl = list.querySelector<HTMLElement>('[data-items]');
  const tpl = list.querySelector<HTMLTemplateElement>('[data-item-template]');
  if (!itemsEl || !tpl) return;

  for (const row of saved) {
    const savedKind = listId === 'descontos' ? restoreDeductionKind(row) : row.kind;
    const chips = [...list.querySelectorAll<HTMLElement>('[data-suggest]')];
    const chip =
      chips.find((c) => c.dataset.suggest === row.name.trim()) ??
      chips.find((c) => c.dataset.kind === (savedKind === 'meal-review' ? 'meal' : savedKind));
    const n = Number(list.dataset.next);
    list.dataset.next = String(n + 1);
    const id = `${list.id}-${n}`;
    const wrap = document.createElement('ul');
    wrap.innerHTML = tpl.innerHTML.replaceAll('__ID__', id);
    const li = wrap.firstElementChild as HTMLElement;

    const modes = chip?.dataset.modes ?? (row.mode === 'hours' ? 'hours-value' : 'value-percent');
    const kind = savedKind || chip?.dataset.kind || 'other';
    const hint =
      kind === 'meal-review' ? '' : (chip?.dataset.hint ?? list.dataset.defaultHint ?? '');
    li.dataset.kind = kind;
    li.dataset.modes = modes;
    li.querySelector('[data-item-name]')!.textContent = row.name;
    li.querySelector('[data-remove]')!.setAttribute('aria-label', `Remover ${row.name}`);

    const modeGroup = li.querySelector<HTMLElement>('[data-mode-group]')!;
    modeGroup.setAttribute('aria-label', `Tipo de valor: ${row.name}`);
    modeGroup.hidden = modes === 'value-only';
    const optAInput = li.querySelector<HTMLInputElement>('[data-opt-a] input')!;
    const optALabel = li.querySelector<HTMLElement>('[data-opt-a] [data-opt-label]')!;
    const optBInput = li.querySelector<HTMLInputElement>('[data-opt-b] input')!;
    const optBLabel = li.querySelector<HTMLElement>('[data-opt-b] [data-opt-label]')!;
    if (modes === 'hours-value') {
      optAInput.value = 'hours';
      optALabel.textContent = 'h';
      optBInput.value = 'value';
      optBLabel.textContent = 'R$';
    } else if (modes === 'days-hours') {
      optAInput.value = 'days';
      optALabel.textContent = 'dias';
      optBInput.value = 'hours';
      optBLabel.textContent = 'h';
    } else {
      optAInput.value = 'value';
      optALabel.textContent = 'R$';
      optBInput.value = 'percent';
      optBLabel.textContent = '%';
    }
    optAInput.checked = row.mode === optAInput.value || modes === 'value-only';
    optBInput.checked = row.mode === optBInput.value && modes !== 'value-only';

    if (row.overtimeRate) {
      const ot = li.querySelector<HTMLInputElement>(
        `[data-overtime-opts] input[value="${row.overtimeRate}"]`,
      );
      if (ot) ot.checked = true;
    }
    if (row.bonusType) {
      const bn = li.querySelector<HTMLInputElement>(
        `[data-bonus-opts] input[value="${row.bonusType}"]`,
      );
      if (bn) bn.checked = true;
    }
    const msg = li.querySelector<HTMLElement>(`#${id}-msg`)!;
    msg.textContent = hint;
    msg.dataset.hint = hint;
    li.querySelector<HTMLInputElement>('.input input')!.value = row.raw ?? '';
    const costInput = li.querySelector<HTMLInputElement>('[data-benefit-cost]');
    if ((kind === 'meal' || kind === 'meal-review') && costInput) {
      costInput.value = row.benefitCost ?? '';
    }
    const mealBase = li.querySelector<HTMLSelectElement>('[data-meal-base]');
    if (kind === 'meal-review' && mealBase) mealBase.value = row.mealBase ?? '';
    syncRowUI(li);
    itemsEl.append(li);
  }
}

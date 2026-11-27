import { formatBRL, parseBRL } from '../lib/money';

const pad = (n: number) => String(n).padStart(2, '0');

/** The visitor's LOCAL date as YYYY-MM-DD (toISOString would give the UTC day). */
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Empty counts as 0; otherwise a number >= 0 (whole when `integer`), else sets `msg` on the field and returns null. */
export function num(input: HTMLInputElement, integer: boolean, msg: string, errors: Map<string, string>): number | null {
  const v = input.value.trim() === '' ? 0 : parseBRL(input.value);
  if (v === null || v < 0 || (integer && !Number.isInteger(v))) { errors.set(input.id, msg); return null; }
  return v;
}

/** Errors appear only after the field was left once (blur), then follow the input live. Returns the new shown set. */
export function syncErrors(errors: Map<string, string>, touched: Set<string>, shown: Set<string>): Set<string> {
  const next = new Set([...errors.keys()].filter((id) => touched.has(id)));
  shown.forEach((id) => { if (!next.has(id)) setFieldError(id, null); });
  next.forEach((id) => setFieldError(id, errors.get(id)!));
  return next;
}

// Lucide circle-alert, same paths as Icon.astro
const ALERT_ICON = '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';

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
  return `${sign === '-' ? '−' : '+'} ${formatBRL(value)}`;
}

export type ResultRow = { label: string; value: string; sub?: string; tone?: 'pos' | 'neg'; strong?: boolean };

/** Updates a ResultCard (and its StickyResult, if any). `value` null shows the empty state. */
export function showResult(cardId: string, value: number | null, sub?: string, rows: ResultRow[] = []): void {
  const card = document.getElementById(cardId);
  if (!card) return;
  const text = value === null ? 'R$ —' : formatBRL(value);
  const v = card.querySelector<HTMLElement>('[data-result-value]')!;
  v.textContent = text;
  v.classList.toggle('result-value--empty', value === null);
  const s = card.querySelector<HTMLElement>('[data-result-sub]')!;
  s.textContent = sub ?? s.dataset.empty ?? '';
  card.querySelector('[data-result-rows]')!.replaceChildren(...rows.map(rowEl));
  document.querySelectorAll(`[data-sticky-for="${cardId}"] [data-sticky-value]`).forEach((el) => { el.textContent = text; });
}

function rowEl(r: ResultRow): HTMLElement {
  const div = document.createElement('div');
  div.className = r.strong ? 'result-row result-row--strong' : 'result-row';
  const dt = document.createElement('dt');
  dt.textContent = r.label;
  if (r.sub) { const small = document.createElement('small'); small.textContent = r.sub; dt.append(small); }
  const dd = document.createElement('dd');
  dd.textContent = r.value;
  if (r.tone) dd.className = r.tone;
  div.append(dt, dd);
  return div;
}

/** Fills every TableNote on the page with the table year used, plus the fallback sentence when needed. */
export function updateTableNote(tableYear: number, fallback: boolean, requestedYear: number): void {
  document.querySelectorAll('[data-table-year]').forEach((el) => { el.textContent = String(tableYear); });
  document.querySelectorAll<HTMLElement>('[data-table-fallback]').forEach((el) => {
    el.hidden = !fallback;
    el.textContent = ` Tabela de ${requestedYear} ainda não publicada; usando a de ${tableYear}.`;
  });
}

/** "Bônus" -> "Bônus" if free, else "Bônus 2", "Bônus 3"… */
export function uniqueName(existing: string[], base: string): string {
  if (!existing.includes(base)) return base;
  let n = 2;
  while (existing.includes(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

export type RawItem = { inputId: string; name: string; mode: 'value' | 'percent'; raw: string; kind: string };

/** Reads the rows of the ItemList with this id. */
export function readItems(listId: string): RawItem[] {
  return [...document.querySelectorAll<HTMLElement>(`#${listId} [data-item]`)].map((li) => {
    const input = li.querySelector<HTMLInputElement>('.input input')!;
    const mode = li.querySelector<HTMLInputElement>('input[type=radio]:checked')?.value === 'percent' ? 'percent' : 'value';
    return { inputId: input.id, name: li.querySelector('[data-item-name]')!.textContent ?? '', mode, raw: input.value, kind: li.dataset.kind ?? 'other' };
  });
}

/** Wires add / remove / R$-% toggle for every ItemList. Changes fire an `input` event on the list so pages recalculate. */
export function initItemLists(): void {
  document.querySelectorAll<HTMLElement>('[data-item-list]').forEach((list) => {
    if (list.dataset.ready) return;
    list.dataset.ready = '1';
    const items = list.querySelector<HTMLElement>('[data-items]')!;
    const tpl = list.querySelector<HTMLTemplateElement>('[data-item-template]')!;
    const addBtn = list.querySelector<HTMLButtonElement>('[data-add]')!;
    const changed = () => list.dispatchEvent(new Event('input', { bubbles: true }));

    const add = (base: string, kind: string) => {
      const names = [...items.querySelectorAll('[data-item-name]')].map((el) => el.textContent ?? '');
      const name = uniqueName(names, base);
      const n = Number(list.dataset.next);
      list.dataset.next = String(n + 1);
      const wrap = document.createElement('ul');
      wrap.innerHTML = tpl.innerHTML.replaceAll('__ID__', `${list.id}-${n}`);
      const li = wrap.firstElementChild as HTMLElement;
      li.dataset.kind = kind;
      li.querySelector('[data-item-name]')!.textContent = name;
      li.querySelector('[data-remove]')!.setAttribute('aria-label', `Remover ${name}`);
      li.querySelector('[role=radiogroup]')!.setAttribute('aria-label', `Tipo de valor: ${name}`);
      items.append(li);
      li.querySelector<HTMLInputElement>('.input input')!.focus();
      changed();
    };

    addBtn.addEventListener('click', () => add('Outro', 'other'));
    list.querySelectorAll<HTMLElement>('[data-suggest]').forEach((chip) =>
      chip.addEventListener('click', () => add(chip.dataset.suggest!, chip.dataset.kind ?? 'other')));
    items.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('[data-remove]');
      if (!btn) return;
      btn.closest('[data-item]')!.remove();
      addBtn.focus();
      changed();
    });
    items.addEventListener('change', (e) => {
      const radio = e.target as HTMLInputElement;
      if (radio.type !== 'radio') return;
      radio.closest('[data-item]')!.querySelector('[data-prefix]')!.textContent = radio.value === 'percent' ? '%' : 'R$';
      changed();
    });
  });
}

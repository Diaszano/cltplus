import { formatBRL, parseBRL } from '../lib/money';
import { differenceInCents } from '../lib/payslip';

type Line = { id: string; name: string; value: number; href?: string };

export function initPayslipComparison() {
  const panel = document.querySelector<HTMLDetailsElement>('#compare-payslip')!;
  const container = panel.querySelector('[data-payslip-lines]')!;
  const reportedValues = new Map<string, string>();

  function render(lines: Line[]) {
    panel.hidden = false;
    const active = new Set(lines.map(({ id }) => id));
    for (const id of reportedValues.keys()) {
      if (!active.has(id)) reportedValues.delete(id);
    }
    container.replaceChildren(
      ...lines.map(({ id, name, value, href }) => {
        const row = document.createElement('div');
        row.className = 'payslip-line field';
        const label = document.createElement('label');
        const box = document.createElement('div');
        const prefix = document.createElement('span');
        const input = document.createElement('input');
        const result = document.createElement('p');
        input.type = 'text';
        input.inputMode = 'decimal';
        input.id = `payslip-${id}`;
        input.value = reportedValues.get(id) ?? '';
        label.htmlFor = input.id;
        label.textContent = `${name} no holerite`;
        prefix.textContent = 'R$';
        box.className = 'input';
        box.append(prefix, input);
        result.className = 'field__hint';
        result.setAttribute('aria-live', 'polite');
        const refresh = () => {
          const reported = parseBRL(input.value);
          const difference = differenceInCents(
            reported === null ? null : Math.round(reported * 100),
            Math.round(value * 100),
          );
          const formatted =
            difference === null ? '—' : (difference > 0 ? '+' : '') + formatBRL(difference / 100);
          result.textContent = `Simulado ${formatBRL(value)} · Diferença ${formatted}`;
        };
        input.addEventListener('input', () => {
          reportedValues.set(id, input.value);
          refresh();
        });
        refresh();
        row.append(label, box, result);
        if (href) {
          const link = document.createElement('a');
          link.className = 'back-link';
          link.href = href;
          link.textContent = `Entender ${name}`;
          row.append(link);
        }
        return row;
      }),
    );
  }

  return {
    render,
    hide: () => {
      panel.hidden = true;
    },
  };
}

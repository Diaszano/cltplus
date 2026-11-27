export function round2(x: number): number {
  const r = Math.round(Number((x * 100).toPrecision(15))) / 100;
  return r === 0 ? 0 : r; // normalizes -0
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const moneyInputFmt = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const decimalInputFmt = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
  useGrouping: false,
});

export type InputFormat = 'money' | 'percent' | 'hours' | 'integer';

export function formatBRL(x: number): string {
  return brl.format(x).replace(/^-/, '\u2212');
}

export function formatMoneyInput(x: number): string {
  return moneyInputFmt.format(round2(x));
}

export function formatDecimalInput(x: number): string {
  return decimalInputFmt.format(round2(x));
}

export function parseBRL(s: string): number | null {
  const t = s.replace(/R\$|\s/g, '');
  if (/^\d+(\.\d{3})*(,\d+)?$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
  if (/^\d+\.\d{1,2}$/.test(t)) return Number(t);
  return null;
}

export function parseHours(s: string): number | null {
  const t = s.trim();
  const hm = /^(\d+):([0-5]\d)$/.exec(t);
  if (hm) return Number(hm[1]) + Number(hm[2]) / 60;
  if (/^\d+([.,]\d+)?$/.test(t)) return Number(t.replace(',', '.'));
  return null;
}

export function formatInputValue(
  raw: string,
  format: InputFormat,
  emptyMode: 'keep' | 'zero' = 'keep',
): string {
  const t = raw.trim();
  if (t === '') return emptyMode === 'zero' ? (format === 'money' ? '0,00' : '0') : '';
  if (format === 'hours') {
    const v = parseHours(t);
    if (v === null) return raw;
    const hm = /^(\d+):([0-5]\d)$/.exec(t);
    if (hm) return `${Number(hm[1])}:${hm[2]}`;
    return formatDecimalInput(v);
  }
  const v = parseBRL(t);
  if (v === null) return raw;
  if (format === 'integer') return Number.isInteger(v) ? String(v) : raw;
  if (format === 'money') return formatMoneyInput(v);
  return formatDecimalInput(v);
}

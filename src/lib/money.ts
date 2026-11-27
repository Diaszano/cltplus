export function round2(x: number): number {
  const r = Math.round(Number((x * 100).toPrecision(15))) / 100;
  return r === 0 ? 0 : r; // normalizes -0
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatBRL(x: number): string {
  return brl.format(x).replace(/^-/, '\u2212');
}

export function parseBRL(s: string): number | null {
  const t = s.replace(/R\$|\s/g, '');
  if (!/^\d+(\.\d{3})*(,\d+)?$/.test(t)) return null;
  return Number(t.replace(/\./g, '').replace(',', '.'));
}

export function parseHours(s: string): number | null {
  const t = s.trim();
  const hm = /^(\d+):([0-5]\d)$/.exec(t);
  if (hm) return Number(hm[1]) + Number(hm[2]) / 60;
  if (/^\d+([.,]\d+)?$/.test(t)) return Number(t.replace(',', '.'));
  return null;
}

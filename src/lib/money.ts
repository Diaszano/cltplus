export function round2(x: number): number {
  const r = Math.round((x + Number.EPSILON) * 100) / 100;
  return r === 0 ? 0 : r; // normalizes -0
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Intl emits a non-breaking space after "R$"; normalize to a plain space.
export function formatBRL(x: number): string {
  return brl.format(x).replace(/\s/g, ' ');
}

export function parseBRL(s: string): number | null {
  const t = s.replace(/R\$|\s/g, '');
  if (!/^\d+(\.\d{3})*(,\d+)?$|^\d+(,\d+)?$/.test(t)) return null;
  return Number(t.replace(/\./g, '').replace(',', '.'));
}

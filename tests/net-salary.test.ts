import { describe, expect, it } from 'bun:test';
import { calcNetSalary } from '../src/lib/net-salary';
import { round2 } from '../src/lib/money';

describe('calcNetSalary', () => {
  it('computes net with earnings and deductions', () => {
    const r = calcNetSalary({ baseSalary: 4500, dependents: 0, year: 2026,
      earnings: [{ name: 'Comissão', mode: 'value', amount: 800 }],
      deductions: [{ name: 'Vale-transporte', mode: 'percent', amount: 6, kind: 'transport' },
                   { name: 'Vale-alimentação', mode: 'value', amount: 50 }] });
    expect(r.gross).toBe(5300);
    expect(r.inss).toBe(543.51);
    expect(r.irrf).toBe(108.84);
    expect(r.deductions).toEqual([{ name: 'Vale-transporte', value: 270 }, { name: 'Vale-alimentação', value: 50 }]);
    expect(r.net).toBe(4327.65);
  });
  it('caps transport at 6% with error', () => {
    const vt = calcNetSalary({ baseSalary: 3000, dependents: 0, year: 2026, earnings: [],
      deductions: [{ name: 'Vale-transporte', mode: 'percent', amount: 8, kind: 'transport' }] });
    expect(vt.deductions[0].value).toBe(180);
    expect(vt.errors['0']).toBe('O máximo que a empresa pode descontar é 6%.');
  });
  it('caps transport given as value', () => {
    const vt = calcNetSalary({ baseSalary: 3000, dependents: 0, year: 2026, earnings: [],
      deductions: [{ name: 'VT', mode: 'value', amount: 200, kind: 'transport' }] });
    expect(vt.deductions[0].value).toBe(180);
    expect(vt.errors['0']).toBeDefined();
  });
  it('falls back for unpublished year', () => {
    const r = calcNetSalary({ baseSalary: 4500, earnings: [], deductions: [], dependents: 0, year: 2027 });
    expect(r.fallback).toBe(true);
    expect(r.tableYear).toBe(2026);
  });
  it('percent deductions apply to gross; earnings % to base', () => {
    const r = calcNetSalary({ baseSalary: 4500, dependents: 0, year: 2026,
      earnings: [{ name: 'Comissão', mode: 'value', amount: 800 }, { name: 'Bônus', mode: 'percent', amount: 10 }],
      deductions: [{ name: 'Sindicato', mode: 'percent', amount: 2 }, { name: 'Vale-transporte', mode: 'percent', amount: 6, kind: 'transport' }] });
    expect(r.earnings[1].value).toBe(450);
    expect(r.deductions[0].value).toBe(round2((5750 * 2) / 100));
    expect(r.deductions[1].value).toBe(270);
    const s = calcNetSalary({ baseSalary: 4500, dependents: 0, year: 2026,
      earnings: [{ name: 'Comissão', mode: 'value', amount: 800 }], deductions: [{ name: 'Sindicato', mode: 'percent', amount: 2 }] });
    expect(s.deductions[0].value).toBe(106);
  });
});

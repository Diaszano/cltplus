import { describe, expect, it } from 'bun:test';
import { calcNetSalary } from '../src/lib/net-salary';
import { round2 } from '../src/lib/money';

describe('calcNetSalary', () => {
  it('calculates PAT participation from benefit cost and keeps fixed amounts', () => {
    const result = calcNetSalary({
      baseSalary: 3000,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [
        { name: 'VA', kind: 'meal', mode: 'percent', amount: 20, benefitCost: 500 },
        { name: 'VA 2', kind: 'meal', mode: 'value', amount: 70 },
      ],
    });
    expect(result.deductions.map(({ value }) => value)).toEqual([100, 70]);
  });
  it('computes net with earnings and deductions', () => {
    const r = calcNetSalary({
      baseSalary: 4500,
      dependents: 0,
      year: 2026,
      earnings: [{ name: 'Comissão', mode: 'value', amount: 800 }],
      deductions: [
        { name: 'Vale-transporte', mode: 'percent', amount: 6, kind: 'transport' },
        { name: 'Vale-alimentação', mode: 'value', amount: 50 },
      ],
    });
    expect(r.gross).toBe(5300);
    expect(r.inss).toBe(543.51);
    expect(r.irrf).toBe(108.84);
    expect(r.deductions).toEqual([
      { name: 'Vale-transporte', value: 270 },
      { name: 'Vale-alimentação', value: 50 },
    ]);
    expect(r.net).toBe(4327.65);
  });
  it('caps transport at 6% with error', () => {
    const vt = calcNetSalary({
      baseSalary: 3000,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [{ name: 'Vale-transporte', mode: 'percent', amount: 8, kind: 'transport' }],
    });
    expect(vt.deductions[0].value).toBe(180);
    expect(vt.errors['0']).toBe('O máximo que a empresa pode descontar é 6%.');
  });
  it('caps transport given as value', () => {
    const vt = calcNetSalary({
      baseSalary: 3000,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [{ name: 'VT', mode: 'value', amount: 200, kind: 'transport' }],
    });
    expect(vt.deductions[0].value).toBe(180);
    expect(vt.errors['0']).toBeDefined();
  });
  it('falls back for unpublished year', () => {
    const r = calcNetSalary({
      baseSalary: 4500,
      earnings: [],
      deductions: [],
      dependents: 0,
      year: 2027,
    });
    expect(r.fallback).toBe(true);
    expect(r.tableYear).toBe(2026);
  });
  it('percent deductions apply to gross; earnings % to base', () => {
    const r = calcNetSalary({
      baseSalary: 4500,
      dependents: 0,
      year: 2026,
      earnings: [
        { name: 'Comissão', mode: 'value', amount: 800 },
        { name: 'Bônus', mode: 'percent', amount: 10 },
      ],
      deductions: [
        { name: 'Sindicato', mode: 'percent', amount: 2 },
        { name: 'Vale-transporte', mode: 'percent', amount: 6, kind: 'transport' },
      ],
    });
    expect(r.earnings[1].value).toBe(450);
    expect(r.deductions[0].value).toBe(round2((5750 * 2) / 100));
    expect(r.deductions[1].value).toBe(270);
    const s = calcNetSalary({
      baseSalary: 4500,
      dependents: 0,
      year: 2026,
      earnings: [{ name: 'Comissão', mode: 'value', amount: 800 }],
      deductions: [{ name: 'Sindicato', mode: 'percent', amount: 2 }],
    });
    expect(s.deductions[0].value).toBe(106);
  });

  it('keeps Auxílio energia and Auxílio internet exempt from INSS and IRRF', () => {
    const base = calcNetSalary({
      baseSalary: 4900,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [],
    });
    const withAllowances = calcNetSalary({
      baseSalary: 4900,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [
        { name: 'Auxílio energia', mode: 'value', amount: 150, kind: 'exempt' },
        { name: 'Auxílio internet', mode: 'value', amount: 100, kind: 'exempt' },
      ],
    });
    expect(withAllowances.gross).toBe(4900);
    expect(withAllowances.exemptTotal).toBe(250);
    expect(withAllowances.inss).toBe(base.inss);
    expect(withAllowances.irrf).toBe(0);
    expect(withAllowances.net).toBe(round2(base.net + 250));
    expect(withAllowances.earnings[0].exempt).toBe(true);
  });

  it('computes overtime in hours (50% and 100%) and in value', () => {
    const ot50 = calcNetSalary({
      baseSalary: 2200,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [
        { name: 'Hora extra', mode: 'hours', amount: 10, kind: 'overtime', overtimeRate: 50 },
      ],
    });
    expect(ot50.earnings[0].value).toBe(150);
    expect(ot50.gross).toBe(2350);

    const ot100 = calcNetSalary({
      baseSalary: 2200,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [
        { name: 'Hora extra', mode: 'hours', amount: 10, kind: 'overtime', overtimeRate: 100 },
      ],
    });
    expect(ot100.earnings[0].value).toBe(200);

    const otVal = calcNetSalary({
      baseSalary: 2200,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [{ name: 'Hora extra', mode: 'value', amount: 300, kind: 'overtime' }],
    });
    expect(otVal.earnings[0].value).toBe(300);
  });

  it('computes adicional noturno in hours with 52m30s reduced hour and 20% rate', () => {
    const r = calcNetSalary({
      baseSalary: 2200,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [{ name: 'Adic. noturno', mode: 'hours', amount: 140, kind: 'night' }],
    });
    expect(r.earnings[0].value).toBe(320);

    const r2 = calcNetSalary({
      baseSalary: 4400,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [{ name: 'Adic. noturno', mode: 'hours', amount: 21, kind: 'night' }],
    });
    expect(r2.earnings[0].value).toBe(96);

    const rVal = calcNetSalary({
      baseSalary: 4400,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [{ name: 'Adic. noturno', mode: 'value', amount: 250, kind: 'night' }],
    });
    expect(rVal.earnings[0].value).toBe(250);
  });

  it('treats bonus salarial with INSS+IRRF and premio (art. 457 §4º) with IRRF only', () => {
    const sal = calcNetSalary({
      baseSalary: 5000,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [
        { name: 'Bônus', mode: 'value', amount: 1000, kind: 'bonus', bonusType: 'salarial' },
      ],
    });
    const premio = calcNetSalary({
      baseSalary: 5000,
      dependents: 0,
      year: 2026,
      deductions: [],
      earnings: [
        { name: 'Bônus', mode: 'value', amount: 1000, kind: 'bonus', bonusType: 'premio' },
      ],
    });
    expect(sal.inssBase).toBe(6000);
    expect(premio.inssBase).toBe(5000);
    expect(premio.irrfBase).toBe(6000);
    expect(premio.inss).toBeLessThan(sal.inss);
    expect(premio.irrf).toBeGreaterThan(0);
  });

  it('reduces INSS and IRRF base for absences and clamps at 0', () => {
    const r = calcNetSalary({
      baseSalary: 5500,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [{ name: 'Faltas', mode: 'value', amount: 600, kind: 'absence' }],
    });
    expect(r.inssBase).toBe(4900);
    expect(r.irrfBase).toBe(4900);
    expect(r.irrf).toBe(0);

    const clamped = calcNetSalary({
      baseSalary: 1000,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [{ name: 'Faltas', mode: 'value', amount: 1500, kind: 'absence' }],
    });
    expect(clamped.inssBase).toBe(0);
    expect(clamped.irrfBase).toBe(0);
    expect(clamped.inss).toBe(0);
  });

  it('deducts alimony from IRRF base without reducing INSS', () => {
    const noAlimony = calcNetSalary({
      baseSalary: 8000,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [],
    });
    const withAlimony = calcNetSalary({
      baseSalary: 8000,
      dependents: 0,
      year: 2026,
      earnings: [],
      deductions: [{ name: 'Pensão', mode: 'value', amount: 1500, kind: 'alimony' }],
    });
    expect(withAlimony.inss).toBe(noAlimony.inss);
    expect(withAlimony.irrf).toBeLessThan(noAlimony.irrf);
  });
});

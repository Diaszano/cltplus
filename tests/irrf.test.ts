import { describe, expect, it } from 'bun:test';
import { calcIrrf } from '../src/lib/irrf';
import { tablesFor } from '../src/lib/tables';

const t = tablesFor(2026).tables;
const ir = (taxableIncome: number, inss: number, dependents = 0, alimony = 0) =>
  calcIrrf({ taxableIncome, inss, dependents, alimony }, t);

describe('calcIrrf 2026', () => {
  it('zeroes tax up to 5000', () => {
    expect(ir(4500, 431.51).tax).toBe(0);
    expect(ir(5000, 501.51).tax).toBe(0);
  });
  it('applies partial reduction and picks method', () => {
    expect(ir(5300, 543.51)).toEqual({ tax: 108.84, method: 'simplified', reduction: 272.95 });
    expect(ir(6000, 641.51)).toEqual({ tax: 385.1, method: 'legal', reduction: 179.75 });
    expect(ir(6000, 641.51, 2).tax).toBe(280.83);
  });
  it('no reduction above 7350', () => {
    expect(ir(8000, 911.51)).toEqual({ tax: 1040.6, method: 'legal', reduction: 0 });
    expect(ir(7350, 821.51).reduction).toBeCloseTo(0, 1);
    expect(ir(7350.01, 821.51).reduction).toBe(0);
  });
  it('boundary just above 5000', () => {
    expect(ir(5000.01, 501.51).tax).toBe(0); // reduction covers table tax
    expect(ir(5100, 515.51).tax).toBe(35.81);
  });
});

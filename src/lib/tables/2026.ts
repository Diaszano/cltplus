import type { TaxTables } from './index';

// Portaria Interministerial MPS/MF nº 13/2026; Lei 15.270/2025
export const tables2026: TaxTables = {
  year: 2026,
  inss: [
    { upTo: 1621, rate: 0.075 },
    { upTo: 2902.84, rate: 0.09 },
    { upTo: 4354.27, rate: 0.12 },
    { upTo: 8475.55, rate: 0.14 },
  ],
  irrf: [
    { upTo: 2428.8, rate: 0, deduction: 0 },
    { upTo: 2826.65, rate: 0.075, deduction: 182.16 },
    { upTo: 3751.05, rate: 0.15, deduction: 394.16 },
    { upTo: 4664.68, rate: 0.225, deduction: 675.49 },
    { upTo: null, rate: 0.275, deduction: 908.73 },
  ],
  dependentDeduction: 189.59,
  simplifiedDiscount: 607.2,
  reduction: { fullUpTo: 5000, fullCap: 312.89, partialUpTo: 7350, a: 978.62, b: 0.133145 },
};

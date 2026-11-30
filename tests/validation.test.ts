import { describe, expect, test } from 'bun:test';
import {
  MSG_ADMISSION,
  MSG_ADVDAY,
  MSG_BASE_SALARY,
  MSG_DAYS,
  MSG_DEPENDENTS,
  MSG_HOURS,
  MSG_HOURS_MAX,
  MSG_INT,
  MSG_MIN,
  MSG_PAYDAY,
  MSG_PERCENT_MAX,
  MSG_START,
  MSG_VACATION_MAX_SOLD,
  MSG_VACATION_SALARY,
  MSG_VACATION_SUM,
  parseVacationMonthQuery,
  validateBestDatesForm,
  validateNetSalaryForm,
  validateOvertimeForm,
  validateTerminationForm,
  validateThirteenthForm,
  validateVacationForm,
  validateVacationMonthForm,
  type RawItem,
} from '../src/lib/validation';

const item = (overrides: Partial<RawItem> = {}): RawItem => ({
  inputId: 'ganhos-1',
  name: 'Item',
  mode: 'value',
  raw: '',
  kind: 'other',
  ...overrides,
});

describe('validateNetSalaryForm', () => {
  test('requires a choice for old meal percentages and preserves the chosen calculation base', () => {
    const row = item({ inputId: 'old-meal', kind: 'meal-review', mode: 'percent', raw: '20' });
    const input = { salario: '3000', dependentes: '', ganhos: [] };
    const unresolved = validateNetSalaryForm({ ...input, descontos: [row] });
    expect(unresolved.ok).toBe(false);
    if (!unresolved.ok) expect(unresolved.errors.has('old-meal-meal-base')).toBe(true);

    const selected = validateNetSalaryForm({
      ...input,
      descontos: [
        { ...row, mealBase: 'gross' },
        { ...row, mealBase: 'pat', benefitCost: '500' },
      ],
    });
    expect(selected.ok).toBe(true);
    if (selected.ok) {
      expect(selected.data.deductions.map(({ item }) => [item.kind, item.benefitCost])).toEqual([
        ['other', undefined],
        ['meal', 500],
      ]);
    }
  });
  test('requires PAT benefit cost in percentage mode and limits the participation', () => {
    const result = validateNetSalaryForm({
      salario: '3000',
      dependentes: '',
      ganhos: [],
      descontos: [
        item({ inputId: 'missing', kind: 'meal', mode: 'percent', raw: '20' }),
        item({ inputId: 'high', kind: 'meal', mode: 'percent', raw: '20,01', benefitCost: '500' }),
      ],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.has('missing-benefit-cost')).toBe(true);
      expect(result.errors.has('high')).toBe(true);
    }
  });
  test('accepts BR and dot-decimal salary, integer dependents, and valid items', () => {
    const r1 = validateNetSalaryForm({
      salario: '5.525,50',
      dependentes: '',
      ganhos: [
        item({ inputId: 'g-1', mode: 'hours', raw: '10:30', kind: 'overtime', overtimeRate: 50 }),
        item({ inputId: 'g-2', mode: 'percent', raw: '20', kind: 'other' }),
      ],
      descontos: [
        item({ inputId: 'd-1', mode: 'value', raw: '150.75', kind: 'alimony' }),
        item({ inputId: 'd-2', mode: 'percent', raw: '150', kind: 'transport' }), // allowed so calcNetSalary applies 6% cap
      ],
    });
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      expect(r1.data.baseSalary).toBe(5525.5);
      expect(r1.data.dependents).toBe(0);
      expect(r1.data.earnings[0].item.amount).toBe(10.5);
      expect(r1.data.earnings[1].item.amount).toBe(20);
      expect(r1.data.deductions[0].item.amount).toBe(150.75);
      expect(r1.data.deductions[1].item.amount).toBe(150);
    }
  });

  test('rejects invalid/zero salary, negative/decimal dependents, and invalid items keyed by inputId', () => {
    const res = validateNetSalaryForm({
      salario: '0,00',
      dependentes: '1,5',
      ganhos: [
        item({ inputId: 'g-bad-h', mode: 'hours', raw: 'abc' }),
        item({ inputId: 'g-max-h', mode: 'hours', raw: '745' }),
      ],
      descontos: [item({ inputId: 'd-pct', mode: 'percent', raw: '101', kind: 'other' })],
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.get('salario')).toBe(MSG_BASE_SALARY);
      expect(res.errors.get('dependentes')).toBe(MSG_DEPENDENTS);
      expect(res.errors.get('g-bad-h')).toBe(MSG_HOURS);
      expect(res.errors.get('g-max-h')).toBe(MSG_HOURS_MAX);
      expect(res.errors.get('d-pct')).toBe(MSG_PERCENT_MAX);
    }
  });
});

describe('validateVacationForm', () => {
  test('parses valid inputs with empty optional fields defaulting to 0', () => {
    const res = validateVacationForm({
      salario: '4500',
      dias: '20',
      vendidos: '',
      adicionais: '',
      dependentes: '',
      pensao: '',
      decimo: true,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({
        salary: 4500,
        days: 20,
        soldDays: 0,
        averageExtras: 0,
        dependents: 0,
        alimony: 0,
        advanceThirteenth: true,
      });
    }
  });

  test('validates bounds and dias + vendidos > 30 even when salario is empty', () => {
    const r1 = validateVacationForm({
      salario: '',
      dias: '25',
      vendidos: '10',
      adicionais: '0',
      dependentes: '0',
      pensao: '0',
      decimo: false,
    });
    expect(r1.ok).toBe(false);
    if (!r1.ok) {
      expect(r1.errors.get('salario')).toBe(MSG_VACATION_SALARY);
      expect(r1.errors.get('vendidos')).toBe(MSG_VACATION_SUM);
    }

    const r2 = validateVacationForm({
      salario: '5000',
      dias: '4',
      vendidos: '11',
      adicionais: '0',
      dependentes: '0',
      pensao: '0',
      decimo: false,
    });
    expect(r2.ok).toBe(false);
    if (!r2.ok) {
      expect(r2.errors.get('dias')).toBe(MSG_DAYS);
      expect(r2.errors.get('vendidos')).toBe(MSG_VACATION_MAX_SOLD);
    }
  });
});

describe('validateVacationMonthForm & parseVacationMonthQuery', () => {
  test('validates with and without adiantamento', () => {
    // 2026-11-30 is Monday (valid start, not 2 days before holiday/weekend)
    const r1 = validateVacationMonthForm({
      salario: '5000',
      inicio: '2026-11-30',
      dias: '15',
      vendidos: '0',
      adicionais: '',
      dependentes: '',
      pensao: '',
      'outros-descontos': '',
      pagamento: '5',
      decimo: false,
      sabado: false,
      adiantamento: false,
      'adv-valor': '',
      'adv-dia': '99', // ignored when adiantamento is false
    });
    expect(r1.ok).toBe(true);
    if (r1.ok) expect(r1.data.advance).toBeUndefined();

    const r2 = validateVacationMonthForm({
      salario: '5000',
      inicio: '2026-11-30',
      dias: '15',
      vendidos: '0',
      adicionais: '200',
      dependentes: '1',
      pensao: '0',
      'outros-descontos': '100',
      pagamento: '5',
      decimo: true,
      sabado: false,
      adiantamento: true,
      'adv-valor': '1000',
      'adv-dia': '15',
    });
    expect(r2.ok).toBe(true);
    if (r2.ok) expect(r2.data.advance).toEqual({ amount: 1000, day: 15 });
  });

  test('accepts Thursday with either schedule and rejects invalid dates, payday, adv-dia, and excess days', () => {
    const thuNoSat = validateVacationMonthForm({
      salario: '5000',
      inicio: '2026-12-03',
      dias: '25',
      vendidos: '10',
      adicionais: '',
      dependentes: '',
      pensao: '',
      'outros-descontos': '',
      pagamento: '11',
      decimo: false,
      sabado: false,
      adiantamento: true,
      'adv-valor': '500',
      'adv-dia': '29',
    });
    expect(thuNoSat.ok).toBe(false);
    if (!thuNoSat.ok) {
      expect(thuNoSat.errors.has('inicio')).toBe(false);
      expect(thuNoSat.errors.get('vendidos')).toBe(MSG_VACATION_SUM);
      expect(thuNoSat.errors.get('pagamento')).toBe(MSG_PAYDAY);
      expect(thuNoSat.errors.get('adv-dia')).toBe(MSG_ADVDAY);
    }

    const thuWithSat = validateVacationMonthForm({
      salario: '5000',
      inicio: '2026-12-03',
      dias: '15',
      vendidos: '0',
      adicionais: '',
      dependentes: '',
      pensao: '',
      'outros-descontos': '',
      pagamento: '5',
      decimo: false,
      sabado: true,
      adiantamento: false,
      'adv-valor': '',
      'adv-dia': '',
    });
    expect(thuWithSat.ok).toBe(true);

    const badIso = validateVacationMonthForm({
      salario: '5000',
      inicio: '2026-02-30',
      dias: '15',
      vendidos: '0',
      adicionais: '',
      dependentes: '',
      pensao: '',
      'outros-descontos': '',
      pagamento: '5',
      decimo: false,
      sabado: false,
      adiantamento: false,
      'adv-valor': '',
      'adv-dia': '',
    });
    expect(badIso.ok).toBe(false);
    if (!badIso.ok) expect(badIso.errors.get('inicio')).toBe(MSG_START);
  });

  test('parseVacationMonthQuery keeps valid params and ignores malformed ones', () => {
    expect(
      parseVacationMonthQuery(
        '?salario=5525&dias=15&vendidos=5&adicionais=300&dependentes=2&pensao=400&decimo=1',
      ),
    ).toEqual({
      salario: 5525,
      dias: 15,
      vendidos: 5,
      adicionais: 300,
      dependentes: 2,
      pensao: 400,
      decimo: true,
    });

    expect(
      parseVacationMonthQuery(
        '?salario=-10&dias=99&vendidos=abc&adicionais=0&dependentes=1.5&pensao=0&decimo=0',
      ),
    ).toEqual({
      salario: undefined,
      dias: undefined,
      vendidos: undefined,
      adicionais: 0,
      dependentes: undefined,
      pensao: undefined,
      decimo: false,
    });
  });
});

describe('validateBestDatesForm', () => {
  test('validates auto mode and admission date bounds', () => {
    const ok = validateBestDatesForm(
      { dias: '30', isCustom: false, p1: '', p2: '', p3: '', admissao: '2024-03-10' },
      2027,
    );
    expect(ok).toEqual({
      ok: true,
      data: { totalDays: 30, split: undefined, admissionDate: '2024-03-10' },
    });

    const bad = validateBestDatesForm(
      { dias: '4', isCustom: false, p1: '', p2: '', p3: '', admissao: '1940-01-01' },
      2027,
    );
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.get('dias')).toBe(MSG_DAYS);
      expect(bad.errors.get('admissao')).toBe(MSG_ADMISSION);
      expect(bad.splitError).toBeNull();
    }

    const badCal = validateBestDatesForm(
      { dias: '20', isCustom: false, p1: '', p2: '', p3: '', admissao: '2025-02-29' },
      2027,
    );
    expect(badCal.ok).toBe(false);
    if (!badCal.ok) expect(badCal.errors.get('admissao')).toBe(MSG_ADMISSION);
  });

  test('validates custom splits, empty/zero parts, and puts illegal split only in splitError', () => {
    const ok2 = validateBestDatesForm(
      { dias: '30', isCustom: true, p1: '15', p2: '15', p3: '', admissao: '' },
      2027,
    );
    expect(ok2).toEqual({
      ok: true,
      data: { totalDays: 30, split: [15, 15], admissionDate: undefined },
    });

    const ok3 = validateBestDatesForm(
      { dias: '30', isCustom: true, p1: '14', p2: '10', p3: '6', admissao: '' },
      2027,
    );
    expect(ok3).toEqual({
      ok: true,
      data: { totalDays: 30, split: [14, 10, 6], admissionDate: undefined },
    });

    const okUnder14 = validateBestDatesForm(
      { dias: '12', isCustom: true, p1: '6', p2: '6', p3: '', admissao: '' },
      2027,
    );
    expect(okUnder14).toEqual({
      ok: true,
      data: { totalDays: 12, split: [6, 6], admissionDate: undefined },
    });

    // Below 24 days no period needs 14+ days
    const okUnder24 = validateBestDatesForm(
      { dias: '20', isCustom: true, p1: '10', p2: '10', p3: '', admissao: '' },
      2027,
    );
    expect(okUnder24).toEqual({
      ok: true,
      data: { totalDays: 20, split: [10, 10], admissionDate: undefined },
    });

    const emptyP1ZeroP2 = validateBestDatesForm(
      { dias: '30', isCustom: true, p1: '', p2: '0', p3: '0', admissao: '' },
      2027,
    );
    expect(emptyP1ZeroP2.ok).toBe(false);
    if (!emptyP1ZeroP2.ok) {
      expect(emptyP1ZeroP2.errors.get('p1')).toBe(MSG_INT);
      expect(emptyP1ZeroP2.errors.get('p2')).toBe(MSG_MIN);
      expect(emptyP1ZeroP2.errors.get('p3')).toBe(MSG_MIN);
    }

    const illegal30 = validateBestDatesForm(
      { dias: '30', isCustom: true, p1: '10', p2: '10', p3: '10', admissao: '' },
      2027,
    );
    expect(illegal30.ok).toBe(false);
    if (!illegal30.ok) {
      expect(illegal30.errors.has('split')).toBe(false);
      expect(illegal30.splitError).toContain('pelo menos 14 dias');
    }

    const illegal12 = validateBestDatesForm(
      { dias: '12', isCustom: true, p1: '5', p2: '4', p3: '3', admissao: '' },
      2027,
    );
    expect(illegal12.ok).toBe(false);
    if (!illegal12.ok) {
      expect(illegal12.errors.has('split')).toBe(false);
      expect(illegal12.splitError).toContain('menos de 24 dias');
    }

    // A 3rd period needs 24 days
    const threeUnder24 = validateBestDatesForm(
      { dias: '23', isCustom: true, p1: '10', p2: '8', p3: '5', admissao: '' },
      2027,
    );
    expect(threeUnder24.ok).toBe(false);
    if (!threeUnder24.ok) expect(threeUnder24.splitError).toContain('menos de 24 dias');

    // From 24 days one period needs 14+ days
    const noLongPeriod = validateBestDatesForm(
      { dias: '24', isCustom: true, p1: '12', p2: '12', p3: '', admissao: '' },
      2027,
    );
    expect(noLongPeriod.ok).toBe(false);
    if (!noLongPeriod.ok) expect(noLongPeriod.splitError).toContain('pelo menos 14 dias');
  });
});

describe('validateThirteenthForm', () => {
  test('accepts valid 13th form and rejects invalid months', () => {
    const ok = validateThirteenthForm({
      salario: '4.500,00',
      meses: '12',
      adicionais: '200,00',
      dependentes: '1',
      pensao: '',
      parcelas: 'two',
    });
    expect(ok).toEqual({
      ok: true,
      data: {
        salary: 4500,
        monthsWorked: 12,
        averageExtras: 200,
        dependents: 1,
        alimony: 0,
        installments: 'two',
      },
    });

    const bad = validateThirteenthForm({
      salario: '4500',
      meses: '13',
      adicionais: '',
      dependentes: '',
      pensao: '',
      parcelas: 'single',
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.has('meses')).toBe(true);
  });
});

describe('validateOvertimeForm', () => {
  test('validates hours and conditional DSR fields', () => {
    const ok = validateOvertimeForm({
      salario: '4500',
      jornada: '220',
      horas50: '10:30',
      horas100: '2,5',
      'horas-noturnas': '',
      'incluir-dsr': true,
      'dias-uteis': '25',
      'domingos-feriados': '5',
      dependentes: '0',
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.data.hours50).toBe(10.5);
      expect(ok.data.hours100).toBe(2.5);
      expect(ok.data.hoursNight).toBe(0);
    }

    const noDsr = validateOvertimeForm({
      salario: '4500',
      jornada: '220',
      horas50: '10',
      horas100: '',
      'horas-noturnas': '',
      'incluir-dsr': false,
      'dias-uteis': '0', // ignored when incluir-dsr is false
      'domingos-feriados': '99',
      dependentes: '0',
    });
    expect(noDsr.ok).toBe(true);
  });
});

describe('validateTerminationForm', () => {
  test('accepts valid termination and rejects termination date before admission', () => {
    const ok = validateTerminationForm({
      salario: '4.500,00',
      admissao: '2024-01-10',
      demissao: '2026-06-15',
      motivo: 'sem-justa-causa',
      aviso: 'indenizado',
      'ferias-vencidas': false,
      'adiantamento-13': '',
      'saldo-fgts': '10000',
      dependentes: '0',
      pensao: '',
    });
    expect(ok.ok).toBe(true);

    const badDates = validateTerminationForm({
      salario: '4500',
      admissao: '2026-06-15',
      demissao: '2026-06-01',
      motivo: 'sem-justa-causa',
      aviso: 'indenizado',
      'ferias-vencidas': false,
      'adiantamento-13': '',
      'saldo-fgts': '',
      dependentes: '0',
      pensao: '',
    });
    expect(badDates.ok).toBe(false);
    if (!badDates.ok) {
      expect(badDates.errors.get('demissao')).toBe(
        'A data de desligamento não pode ser anterior à admissão.',
      );
    }
  });
});

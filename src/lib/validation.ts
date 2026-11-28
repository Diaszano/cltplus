import { z } from 'zod';
import { parseBRL, parseHours } from './money';
import { PAT_MAX_PERCENT, type Item } from './net-salary';
import { addDays, diffDays, weekday } from './calendar/dates';
import { holidayOn, type CalendarOptions } from './calendar/holidays';
import { isLegalSplit, isValidStart } from './calendar/best-dates';

export const MSG_BASE_SALARY = 'Informe o salário base para calcular.';
export const MSG_VACATION_SALARY = 'Informe o salário bruto para calcular.';
export const MSG_AMOUNT = 'Informe um valor válido, como 150,00.';
export const MSG_HOURS = 'Informe as horas, como 10, 10,5 ou 10:30.';
export const MSG_HOURS_MAX = 'Informe até 744 horas no mês.';
export const MSG_PERCENT_MAX = 'Informe uma porcentagem de 0 a 100%.';
export const MSG_INT = 'Informe um número inteiro de dias.';
export const MSG_DEPENDENTS = 'Informe um número inteiro, como 0, 1 ou 2.';
export const MSG_START = 'Informe a data de início das férias.';
export const MSG_PAYDAY = 'Informe um número de 1 a 10.';
export const MSG_PAYDAY_CALENDAR = 'Informe um dia de 1 a 31.';
export const MSG_DAYS_ABSENCE = 'Informe de 0 a 30 dias.';
export const MSG_ADVDAY = 'Informe um dia de 1 a 28.';
export const MSG_DAYS = 'As férias precisam ter de 5 a 30 dias.';
export const MSG_VACATION_MAX_SOLD =
  'Você pode vender no máximo 10 dias (1/3 de 30). Ajuste para 10 ou menos.';
export const MSG_VACATION_SUM = 'Férias e dias vendidos somam mais de 30 dias.';
export const MSG_MIN = 'Informe pelo menos 5 dias ou deixe vazio.';
export const MSG_ADMISSION = 'Informe uma data de admissão válida.';

type Issue = z.ZodError['issues'][number];

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function vacationStartError(
  iso: string,
  workSaturday: boolean,
  calendar: CalendarOptions = { carnival: false },
): string | null {
  const opts = { workSaturday, ...calendar };
  if (isValidStart(iso, opts)) return null;
  for (const n of [1, 2]) {
    const d = addDays(iso, n);
    const name = holidayOn(d, opts);
    if (name)
      return `As férias não podem começar 2 dias antes de um feriado (${name}). Escolha outra data.`;
  }
  const wd = weekday(iso);
  if (wd === 0 || (wd === 6 && !opts.workSaturday) || holidayOn(iso, opts)) {
    return 'Escolha um dia útil para começar as férias.';
  }
  if (opts.workSaturday) {
    return 'As férias não podem começar numa sexta ou sábado: faltam 2 dias para o domingo (DSR). Escolha de segunda a quinta.';
  }
  return `As férias não podem começar numa ${wd === 4 ? 'quinta' : 'sexta'}: faltam 2 dias para o fim de semana. Escolha de segunda a quarta.`;
}

export function collectZodErrors(
  error: z.ZodError,
  resolveKey: (issue: Issue) => string | undefined = (issue) =>
    issue.path.length ? String(issue.path[issue.path.length - 1]) : undefined,
): Map<string, string> {
  const errors = new Map<string, string>();
  for (const issue of error.issues) {
    const key = resolveKey(issue);
    if (key && !errors.has(key)) errors.set(key, issue.message);
  }
  return errors;
}

function addCustomError(ctx: z.RefinementCtx, message: string): typeof z.NEVER {
  ctx.addIssue({ code: 'custom', message });
  return z.NEVER;
}

export function positiveMoneyField(msg: string) {
  return z.string().transform((raw, ctx) => {
    const v = parseBRL(raw);
    if (v === null || v <= 0) return addCustomError(ctx, msg);
    return v;
  });
}

export function nonNegativeMoneyField(msg: string) {
  return z.string().transform((raw, ctx) => {
    const v = raw.trim() === '' ? 0 : parseBRL(raw);
    if (v === null || v < 0) return addCustomError(ctx, msg);
    return v;
  });
}

export function nonNegativeIntField(msg: string) {
  return z.string().transform((raw, ctx) => {
    const v = raw.trim() === '' ? 0 : parseBRL(raw);
    if (v === null || v < 0 || !Number.isInteger(v)) return addCustomError(ctx, msg);
    return v;
  });
}

export function requiredIntField(
  msg: string,
  range?: { min: number; max: number; rangeMsg?: string },
) {
  return z.string().transform((raw, ctx) => {
    const v = raw.trim() === '' ? null : parseBRL(raw);
    if (v === null || !Number.isInteger(v)) return addCustomError(ctx, msg);
    if (range && (v < range.min || v > range.max))
      return addCustomError(ctx, range.rangeMsg ?? msg);
    return v;
  });
}

export const vacationDaysPairSchema = z
  .object({
    dias: nonNegativeIntField(MSG_INT).refine((v) => v >= 5 && v <= 30, { message: MSG_DAYS }),
    vendidos: nonNegativeIntField(MSG_INT).refine((v) => v <= 10, {
      message: MSG_VACATION_MAX_SOLD,
    }),
  })
  .superRefine(({ dias, vendidos }, ctx) => {
    if (dias + vendidos > 30) {
      ctx.addIssue({ code: 'custom', path: ['vendidos'], message: MSG_VACATION_SUM });
    }
  });

export function optionalAdmissionDateField(maxYear: number) {
  return z.string().transform((raw, ctx) => {
    const t = raw.trim();
    if (t === '') return undefined;
    if (!isValidISODate(t)) return addCustomError(ctx, MSG_ADMISSION);
    const year = Number(t.slice(0, 4));
    if (year < 1950 || year > maxYear) return addCustomError(ctx, MSG_ADMISSION);
    return t;
  });
}

export function splitPartField(required: boolean) {
  return z.string().transform((raw, ctx) => {
    if (raw.trim() === '') return required ? addCustomError(ctx, MSG_INT) : 0;
    const v = parseBRL(raw);
    if (v === null || !Number.isInteger(v) || v < 0) return addCustomError(ctx, MSG_INT);
    if (v === 0) return addCustomError(ctx, MSG_MIN);
    return v;
  });
}

export const rawItemSchema = z.object({
  inputId: z.string(),
  name: z.string(),
  mode: z.enum(['value', 'percent', 'hours', 'days']),
  raw: z.string(),
  kind: z.string(),
  benefitCost: z.string().optional(),
  mealBase: z.enum(['gross', 'pat']).optional(),
  overtimeRate: z.union([z.literal(50), z.literal(100)]).optional(),
  bonusType: z.enum(['salarial', 'premio']).optional(),
});

export type RawItem = z.infer<typeof rawItemSchema>;

export function createItemSchema(isDeduction: boolean) {
  return rawItemSchema.transform((r, ctx): { inputId: string; item: Item } => {
    let kind = r.kind;
    if (isDeduction && kind === 'meal-review') {
      if (r.mode === 'percent' && r.mealBase === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['mealBase'],
          message: 'Escolha a base do percentual salvo.',
        });
        return z.NEVER;
      }
      kind = r.mealBase === 'pat' ? 'meal' : 'other';
    }
    const trimmed = r.raw.trim();
    let amount: number | null;
    if (trimmed === '') {
      amount = 0;
    } else if (r.mode === 'hours') {
      amount = parseHours(r.raw);
      if (amount === null) return addCustomError(ctx, MSG_HOURS);
      if (amount > 744) return addCustomError(ctx, MSG_HOURS_MAX);
    } else if (r.mode === 'days') {
      amount = parseBRL(r.raw);
      if (amount === null || !Number.isInteger(amount) || amount < 0 || amount > 30) {
        return addCustomError(ctx, MSG_DAYS_ABSENCE);
      }
    } else {
      amount = parseBRL(r.raw);
      if (amount === null || amount < 0) return addCustomError(ctx, MSG_AMOUNT);
      if (isDeduction && r.mode === 'percent' && r.kind !== 'transport' && amount > 100) {
        return addCustomError(ctx, MSG_PERCENT_MAX);
      }
    }
    let benefitCost: number | undefined;
    if (isDeduction && kind === 'meal' && r.mode === 'percent') {
      if (amount > PAT_MAX_PERCENT) {
        return addCustomError(ctx, 'No PAT, a participação máxima é de 20%.');
      }
      const cost = parseBRL(r.benefitCost ?? '');
      if (cost === null || !Number.isFinite(cost)) {
        ctx.addIssue({
          code: 'custom',
          path: ['benefitCost'],
          message: 'Informe o custo direto do benefício.',
        });
        return z.NEVER;
      }
      benefitCost = cost;
    }
    return {
      inputId: r.inputId,
      item: {
        name: r.name,
        mode: r.mode,
        amount,
        kind: kind as Item['kind'],
        benefitCost,
        overtimeRate: r.overtimeRate,
        bonusType: r.bonusType,
      },
    };
  });
}

export const netSalaryFormSchema = z.object({
  salario: positiveMoneyField(MSG_BASE_SALARY),
  dependentes: nonNegativeIntField(MSG_DEPENDENTS),
  jornada: requiredIntField('Informe uma carga horária válida.', { min: 1, max: 744 }).optional(),
  ganhos: z.array(createItemSchema(false)),
  descontos: z.array(createItemSchema(true)),
});

export function validateNetSalaryForm(raw: {
  salario: string;
  dependentes: string;
  jornada?: string;
  ganhos: RawItem[];
  descontos: RawItem[];
}):
  | {
      ok: true;
      data: {
        baseSalary: number;
        dependents: number;
        monthlyHours?: number;
        earnings: { inputId: string; item: Item }[];
        deductions: { inputId: string; item: Item }[];
      };
    }
  | { ok: false; errors: Map<string, string> } {
  const res = netSalaryFormSchema.safeParse(raw);
  if (!res.success) {
    const errors = collectZodErrors(res.error, (issue) => {
      const [head, idx, field] = issue.path;
      if (head === 'ganhos' && typeof idx === 'number') return raw.ganhos[idx]?.inputId;
      if (head === 'descontos' && typeof idx === 'number') {
        const id = raw.descontos[idx]?.inputId;
        if (!id) return undefined;
        if (field === 'benefitCost') return `${id}-benefit-cost`;
        if (field === 'mealBase') return `${id}-meal-base`;
        return id;
      }
      return head !== undefined ? String(head) : undefined;
    });
    return { ok: false, errors };
  }
  return {
    ok: true,
    data: {
      baseSalary: res.data.salario,
      dependents: res.data.dependentes,
      monthlyHours: res.data.jornada,
      earnings: res.data.ganhos,
      deductions: res.data.descontos,
    },
  };
}

export const vacationFormSchema = z.object({
  salario: positiveMoneyField(MSG_VACATION_SALARY),
  period: vacationDaysPairSchema,
  adicionais: nonNegativeMoneyField(MSG_AMOUNT),
  dependentes: nonNegativeIntField(MSG_DEPENDENTS),
  pensao: nonNegativeMoneyField(MSG_AMOUNT),
  decimo: z.boolean(),
});

export function validateVacationForm(raw: {
  salario: string;
  dias: string;
  vendidos: string;
  adicionais: string;
  dependentes: string;
  pensao: string;
  decimo: boolean;
}):
  | {
      ok: true;
      data: {
        salary: number;
        days: number;
        soldDays: number;
        averageExtras: number;
        dependents: number;
        alimony: number;
        advanceThirteenth: boolean;
      };
    }
  | { ok: false; errors: Map<string, string> } {
  const res = vacationFormSchema.safeParse({
    salario: raw.salario,
    period: { dias: raw.dias, vendidos: raw.vendidos },
    adicionais: raw.adicionais,
    dependentes: raw.dependentes,
    pensao: raw.pensao,
    decimo: raw.decimo,
  });
  if (!res.success) {
    return { ok: false, errors: collectZodErrors(res.error) };
  }
  return {
    ok: true,
    data: {
      salary: res.data.salario,
      days: res.data.period.dias,
      soldDays: res.data.period.vendidos,
      averageExtras: res.data.adicionais,
      dependents: res.data.dependentes,
      alimony: res.data.pensao,
      advanceThirteenth: res.data.decimo,
    },
  };
}

export function createVacationMonthSchema(opts: {
  workSaturday: boolean;
  hasAdvance: boolean;
  paydayType?: 'business' | 'calendar';
  calendar?: CalendarOptions;
}) {
  const isCalendar = opts.paydayType === 'calendar';
  return z.object({
    salario: positiveMoneyField(MSG_VACATION_SALARY),
    inicio: z.string().transform((raw, ctx) => {
      const t = raw.trim();
      if (!t || !isValidISODate(t)) return addCustomError(ctx, MSG_START);
      const err = vacationStartError(t, opts.workSaturday, opts.calendar);
      if (err) return addCustomError(ctx, err);
      return t;
    }),
    period: vacationDaysPairSchema,
    adicionais: nonNegativeMoneyField(MSG_AMOUNT),
    dependentes: nonNegativeIntField(MSG_DEPENDENTS),
    pensao: nonNegativeMoneyField(MSG_AMOUNT),
    'outros-descontos': nonNegativeMoneyField(MSG_AMOUNT),
    pagamento: requiredIntField(
      isCalendar ? MSG_PAYDAY_CALENDAR : MSG_PAYDAY,
      isCalendar ? { min: 1, max: 31 } : { min: 1, max: 10 },
    ),
    decimo: z.boolean(),
    'adv-valor': opts.hasAdvance
      ? nonNegativeMoneyField(MSG_AMOUNT)
      : z.string().transform(() => 0),
    'adv-dia': opts.hasAdvance
      ? requiredIntField(MSG_ADVDAY, { min: 1, max: 28 })
      : z.string().transform(() => 0),
  });
}

export function validateVacationMonthForm(raw: {
  salario: string;
  inicio: string;
  dias: string;
  vendidos: string;
  adicionais: string;
  dependentes: string;
  pensao: string;
  'outros-descontos': string;
  pagamento: string;
  pagamentoTipo?: 'business' | 'calendar';
  calendar?: CalendarOptions;
  decimo: boolean;
  sabado: boolean;
  adiantamento: boolean;
  'adv-valor': string;
  'adv-dia': string;
}):
  | {
      ok: true;
      data: {
        salary: number;
        start: string;
        days: number;
        soldDays: number;
        averageExtras: number;
        dependents: number;
        alimony: number;
        otherDeductions: number;
        payday: number;
        paydayType: 'business' | 'calendar';
        advanceThirteenth: boolean;
        advance?: { amount: number; day: number };
      };
    }
  | { ok: false; errors: Map<string, string> } {
  const paydayType = raw.pagamentoTipo === 'calendar' ? 'calendar' : 'business';
  const schema = createVacationMonthSchema({
    workSaturday: raw.sabado,
    hasAdvance: raw.adiantamento,
    paydayType,
    calendar: raw.calendar,
  });
  const res = schema.safeParse({
    salario: raw.salario,
    inicio: raw.inicio,
    period: { dias: raw.dias, vendidos: raw.vendidos },
    adicionais: raw.adicionais,
    dependentes: raw.dependentes,
    pensao: raw.pensao,
    'outros-descontos': raw['outros-descontos'],
    pagamento: raw.pagamento,
    decimo: raw.decimo,
    'adv-valor': raw['adv-valor'],
    'adv-dia': raw['adv-dia'],
  });
  if (!res.success) {
    return { ok: false, errors: collectZodErrors(res.error) };
  }
  return {
    ok: true,
    data: {
      salary: res.data.salario,
      start: res.data.inicio,
      days: res.data.period.dias,
      soldDays: res.data.period.vendidos,
      averageExtras: res.data.adicionais,
      dependents: res.data.dependentes,
      alimony: res.data.pensao,
      otherDeductions: res.data['outros-descontos'],
      payday: res.data.pagamento,
      paydayType,
      advanceThirteenth: res.data.decimo,
      advance: raw.adiantamento
        ? { amount: res.data['adv-valor'], day: res.data['adv-dia'] }
        : undefined,
    },
  };
}

const queryNum = (check: z.ZodNumber) =>
  z
    .string()
    .transform((s, ctx) => {
      if (s.trim() === '') return addCustomError(ctx, 'empty');
      const n = Number(s);
      if (!Number.isFinite(n)) return addCustomError(ctx, 'nan');
      return n;
    })
    .pipe(check)
    .optional()
    .catch(undefined);

export const vacationMonthQuerySchema = z.object({
  salario: queryNum(z.number().positive()),
  inicio: z.string().refine(isValidISODate).optional().catch(undefined),
  dias: queryNum(z.number().int().min(5).max(30)),
  vendidos: queryNum(z.number().int().min(0).max(10)),
  adicionais: queryNum(z.number().min(0)),
  dependentes: queryNum(z.number().int().min(0)),
  pensao: queryNum(z.number().positive()),
  decimo: z
    .string()
    .optional()
    .transform((v) => v === '1')
    .catch(false),
  sabado: z
    .string()
    .transform((v) => (v === '1' ? true : undefined))
    .optional()
    .catch(undefined),
});

export function parseVacationMonthQuery(
  search: string | URLSearchParams,
): z.infer<typeof vacationMonthQuerySchema> {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search;
  const get = (k: string) => q.get(k) ?? undefined;
  const parsed = vacationMonthQuerySchema.parse({
    salario: get('salario'),
    inicio: get('inicio'),
    dias: get('dias'),
    vendidos: get('vendidos'),
    adicionais: get('adicionais'),
    dependentes: get('dependentes'),
    pensao: get('pensao'),
    decimo: get('decimo'),
    sabado: get('sabado'),
  });
  if (parsed.inicio === undefined) delete parsed.inicio;
  if (parsed.sabado === undefined) delete parsed.sabado;
  return parsed;
}

export function createBestDatesSchema(opts: { isCustom: boolean; maxAdmissionYear: number }) {
  const diasField = requiredIntField(MSG_DAYS, { min: 5, max: 30 });
  const admissao = optionalAdmissionDateField(opts.maxAdmissionYear);
  if (!opts.isCustom) {
    return z.object({
      schedule: z.object({ dias: diasField }),
      admissao,
    });
  }
  return z.object({
    schedule: z
      .object({
        dias: diasField,
        p1: splitPartField(true),
        p2: splitPartField(false),
        p3: splitPartField(false),
      })
      .superRefine(({ dias, p1, p2, p3 }, ctx) => {
        const parts = [p1, p2, p3].filter((n) => n !== 0);
        if (!isLegalSplit(dias, parts)) {
          const msg =
            dias < 14
              ? `Divisão inválida: para saldo menor que 14 dias, use até 2 períodos de pelo menos 5 dias, somando ${dias} dias.`
              : `Divisão inválida: até 3 períodos, um com pelo menos 14 dias, os outros com pelo menos 5, somando ${dias} dias.`;
          ctx.addIssue({ code: 'custom', path: ['split'], message: msg });
        }
      }),
    admissao,
  });
}

export function validateBestDatesForm(
  raw: { dias: string; isCustom: boolean; p1: string; p2: string; p3: string; admissao: string },
  maxAdmissionYear: number,
):
  | { ok: true; data: { totalDays: number; split?: number[]; admissionDate?: string } }
  | { ok: false; errors: Map<string, string>; splitError: string | null } {
  const schema = createBestDatesSchema({ isCustom: raw.isCustom, maxAdmissionYear });
  const res = schema.safeParse({
    schedule: raw.isCustom
      ? { dias: raw.dias, p1: raw.p1, p2: raw.p2, p3: raw.p3 }
      : { dias: raw.dias },
    admissao: raw.admissao,
  });
  if (!res.success) {
    const errors = collectZodErrors(res.error);
    const splitError = errors.get('split') ?? null;
    errors.delete('split');
    return { ok: false, errors, splitError };
  }
  const schedule = res.data.schedule as { dias: number; p1?: number; p2?: number; p3?: number };
  const split = raw.isCustom
    ? [schedule.p1!, schedule.p2!, schedule.p3!].filter((n) => n !== 0)
    : undefined;
  return {
    ok: true,
    data: {
      totalDays: schedule.dias,
      split,
      admissionDate: res.data.admissao,
    },
  };
}

export function nonNegativeHoursField() {
  return z.string().transform((raw, ctx) => {
    const trimmed = raw.trim();
    if (trimmed === '') return 0;
    const v = parseHours(raw);
    if (v === null) return addCustomError(ctx, MSG_HOURS);
    if (v > 744) return addCustomError(ctx, MSG_HOURS_MAX);
    return v;
  });
}

export const thirteenthFormSchema = z.object({
  salario: positiveMoneyField(MSG_VACATION_SALARY),
  meses: requiredIntField('Informe um número inteiro de 1 a 12.', { min: 1, max: 12 }),
  adicionais: nonNegativeMoneyField(MSG_AMOUNT),
  dependentes: nonNegativeIntField(MSG_DEPENDENTS),
  pensao: nonNegativeMoneyField(MSG_AMOUNT),
  parcelas: z.enum(['two', 'single']),
});

export function validateThirteenthForm(raw: {
  salario: string;
  meses: string;
  adicionais: string;
  dependentes: string;
  pensao: string;
  parcelas: 'two' | 'single';
}):
  | {
      ok: true;
      data: {
        salary: number;
        monthsWorked: number;
        averageExtras: number;
        dependents: number;
        alimony: number;
        installments: 'two' | 'single';
      };
    }
  | { ok: false; errors: Map<string, string> } {
  const res = thirteenthFormSchema.safeParse(raw);
  if (!res.success) {
    return { ok: false, errors: collectZodErrors(res.error) };
  }
  return {
    ok: true,
    data: {
      salary: res.data.salario,
      monthsWorked: res.data.meses,
      averageExtras: res.data.adicionais,
      dependents: res.data.dependentes,
      alimony: res.data.pensao,
      installments: res.data.parcelas,
    },
  };
}

export function createOvertimeFormSchema(includeDsr: boolean) {
  return z.object({
    salario: positiveMoneyField(MSG_VACATION_SALARY),
    jornada: requiredIntField('Informe a carga horária mensal (ex.: 220).', { min: 1, max: 744 }),
    horas50: nonNegativeHoursField(),
    horas100: nonNegativeHoursField(),
    'horas-noturnas': nonNegativeHoursField(),
    'dias-uteis': includeDsr
      ? requiredIntField('Informe de 1 a 31 dias úteis.', { min: 1, max: 31 })
      : z.string().transform(() => 0),
    'domingos-feriados': includeDsr
      ? nonNegativeIntField(MSG_INT).refine((v) => v <= 15, {
          message: 'Informe até 15 dias de descanso.',
        })
      : z.string().transform(() => 0),
    dependentes: nonNegativeIntField(MSG_DEPENDENTS),
  });
}

export function validateOvertimeForm(raw: {
  salario: string;
  jornada: string;
  horas50: string;
  horas100: string;
  'horas-noturnas': string;
  'incluir-dsr': boolean;
  'dias-uteis': string;
  'domingos-feriados': string;
  dependentes: string;
}):
  | {
      ok: true;
      data: {
        salary: number;
        monthlyHours: number;
        hours50: number;
        hours100: number;
        hoursNight: number;
        includeDsr: boolean;
        businessDays: number;
        restDays: number;
        dependents: number;
      };
    }
  | { ok: false; errors: Map<string, string> } {
  const schema = createOvertimeFormSchema(raw['incluir-dsr']);
  const res = schema.safeParse({
    salario: raw.salario,
    jornada: raw.jornada,
    horas50: raw.horas50,
    horas100: raw.horas100,
    'horas-noturnas': raw['horas-noturnas'],
    'dias-uteis': raw['dias-uteis'],
    'domingos-feriados': raw['domingos-feriados'],
    dependentes: raw.dependentes,
  });
  if (!res.success) {
    return { ok: false, errors: collectZodErrors(res.error) };
  }
  return {
    ok: true,
    data: {
      salary: res.data.salario,
      monthlyHours: res.data.jornada,
      hours50: res.data.horas50,
      hours100: res.data.horas100,
      hoursNight: res.data['horas-noturnas'],
      includeDsr: raw['incluir-dsr'],
      businessDays: res.data['dias-uteis'],
      restDays: res.data['domingos-feriados'],
      dependents: res.data.dependentes,
    },
  };
}

function requiredDateField(msg: string) {
  return z.string().transform((raw, ctx) => {
    const t = raw.trim();
    if (!t || !isValidISODate(t)) return addCustomError(ctx, msg);
    const year = Number(t.slice(0, 4));
    if (year < 1950) return addCustomError(ctx, msg);
    return t;
  });
}

export const terminationFormSchema = z
  .object({
    salario: positiveMoneyField(MSG_VACATION_SALARY),
    admissao: requiredDateField('Informe a data de admissão.'),
    demissao: requiredDateField('Informe a data de desligamento.'),
    motivo: z.enum(['sem-justa-causa', 'pedido-demissao', 'justa-causa', 'acordo']),
    aviso: z.enum(['trabalhado', 'indenizado', 'dispensado']),
    'ferias-vencidas': z.boolean(),
    'adiantamento-13': nonNegativeMoneyField(MSG_AMOUNT),
    'saldo-fgts': nonNegativeMoneyField(MSG_AMOUNT),
    dependentes: nonNegativeIntField(MSG_DEPENDENTS),
    pensao: nonNegativeMoneyField(MSG_AMOUNT),
  })
  .superRefine(({ admissao, demissao }, ctx) => {
    if (diffDays(admissao, demissao) < 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['demissao'],
        message: 'A data de desligamento não pode ser anterior à admissão.',
      });
    }
  });

export function validateTerminationForm(raw: {
  salario: string;
  admissao: string;
  demissao: string;
  motivo: string;
  aviso: string;
  'ferias-vencidas': boolean;
  'adiantamento-13': string;
  'saldo-fgts': string;
  dependentes: string;
  pensao: string;
}):
  | {
      ok: true;
      data: {
        salary: number;
        admissionDate: string;
        terminationDate: string;
        reason: 'sem-justa-causa' | 'pedido-demissao' | 'justa-causa' | 'acordo';
        noticeType: 'trabalhado' | 'indenizado' | 'dispensado';
        hasAccruedVacation: boolean;
        thirteenthAdvancePaid: number;
        fgtsBalance: number;
        dependents: number;
        alimony: number;
      };
    }
  | { ok: false; errors: Map<string, string> } {
  const res = terminationFormSchema.safeParse(raw);
  if (!res.success) {
    return { ok: false, errors: collectZodErrors(res.error) };
  }
  return {
    ok: true,
    data: {
      salary: res.data.salario,
      admissionDate: res.data.admissao,
      terminationDate: res.data.demissao,
      reason: res.data.motivo,
      noticeType: res.data.aviso,
      hasAccruedVacation: res.data['ferias-vencidas'],
      thirteenthAdvancePaid: res.data['adiantamento-13'],
      fgtsBalance: res.data['saldo-fgts'],
      dependents: res.data.dependentes,
      alimony: res.data.pensao,
    },
  };
}

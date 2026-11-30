import { addDays, diffDays, weekday } from './dates';
import { holidayOn, type CalendarOptions } from './holidays';

export type Period = {
  start: string;
  end: string;
  days: number;
  offStart: string;
  offEnd: string;
  offDays: number;
  reason: string;
};
export type Plan = { periods: Period[]; totalOff: number; gain: number };
type Opts = CalendarOptions & { workSaturday: boolean };

export function isRestDay(iso: string, o: Opts): boolean {
  const wd = weekday(iso);
  return wd === 0 || (wd === 6 && !o.workSaturday) || Boolean(holidayOn(iso, o));
}

// Art. 134 §3º: the paid weekly rest (DSR) is Sunday, even when Saturday is also a day off.
export function startDateError(iso: string, o: Opts): string | null {
  if (isRestDay(iso, o)) return 'Escolha um dia útil para começar as férias.';
  for (const n of [1, 2]) {
    const next = addDays(iso, n);
    const name = holidayOn(next, o);
    if (name) return `As férias não podem começar nos dois dias que antecedem ${name}.`;
    if (weekday(next) === 0) {
      return 'As férias não podem começar nos dois dias que antecedem o domingo (DSR).';
    }
  }
  return null;
}

export const isValidStart = (iso: string, o: Opts) => startDateError(iso, o) === null;

export function offSpan(start: string, days: number, o: Opts) {
  let offStart = start,
    offEnd = addDays(start, days - 1);
  while (isRestDay(addDays(offStart, -1), o)) offStart = addDays(offStart, -1);
  while (isRestDay(addDays(offEnd, 1), o)) offEnd = addDays(offEnd, 1);
  return { offStart, offEnd, offDays: diffDays(offStart, offEnd) + 1 };
}

const addYears = (iso: string, n: number) => {
  const y = Number(iso.slice(0, 4)) + n,
    md = iso.slice(5);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return `${y}-${md === '02-29' && !leap ? '02-28' : md}`;
};

// art. 134 §1º: 1-3 parts, each >= 5, one of them >= 14 (so 14 + 5 + 5 = 24 is the smallest 3-part
// split). Below 24 days the 14-day part is not required and at most 2 parts fit.
export const isLegalSplit = (totalDays: number, parts: number[]) => {
  if (!Number.isInteger(totalDays) || totalDays < 5 || totalDays > 30) return false;
  if (!parts.length || !parts.every((n) => Number.isInteger(n) && n >= 5)) return false;
  if (parts.reduce((s, n) => s + n, 0) !== totalDays) return false;
  if (totalDays >= 24) return parts.length <= 3 && Math.max(...parts) >= 14;
  return parts.length <= 2;
};

/** `totalDays` in `parts` periods: every extra period gets the 5-day minimum, the first keeps the rest. */
export const defaultSplit = (totalDays: number, parts: number) => [
  totalDays - 5 * (parts - 1),
  ...Array<number>(parts - 1).fill(5),
];

/** Most periods the user may ask for: a 2nd from 10 days (5 + 5) and a 3rd from 24 (14 + 5 + 5). */
export const maxSplitParts = (totalDays: number) => (totalDays >= 24 ? 3 : totalDays >= 10 ? 2 : 1);

function splitsOf(total: number): number[][] {
  const out: number[][] = [];
  if (total < 5) return out;
  if (total < 24) {
    out.push([total]);
    for (let a = Math.ceil(total / 2); a <= total - 5; a++) {
      const b = total - a;
      if (b >= 5 && b <= a) out.push([a, b]);
    }
    return out;
  }
  out.push([total]);
  for (let a = 14; a <= total - 5; a++) {
    const b = total - a;
    if (b <= a) out.push([a, b]);
    for (let c = 5; c <= a && total - a - c >= 5; c++) {
      const d = total - a - c;
      if (d <= c) out.push([a, c, d]);
    }
  }
  return out;
}

type Cand = {
  start: string;
  days: number;
  offStart: string;
  offEnd: string;
  offDays: number;
  s: number;
  e: number;
};

export function bestVacationPlans(
  i: {
    year: number;
    totalDays: number;
    split?: number[];
    workSaturday: boolean;
    admissionDate?: string;
    /** earliest allowed start (the page passes today + 30 days, art. 135 notice) */
    minStart?: string;
  } & CalendarOptions,
): Plan[] {
  const city = i.city ?? 'bh';
  const o: Opts = {
    workSaturday: i.workSaturday,
    carnival: i.carnival,
    city,
    corpusChristi: i.corpusChristi,
  };
  const y0 = `${i.year}-01-01`,
    y1 = `${i.year}-12-31`;
  const fixed = i.split && [...i.split].sort((a, b) => b - a);
  if (fixed && !isLegalSplit(i.totalDays, fixed)) return [];
  const splits = fixed ? [fixed] : splitsOf(i.totalDays);
  const lengths = [...new Set(splits.flat())];

  // concessive windows that can hold a start in `year`
  const windows: [string, string][] = [];
  if (!i.admissionDate) windows.push([y0, '9999-12-31']);
  else
    for (let k = 1; ; k++) {
      const ws = addYears(i.admissionDate, k),
        we = addDays(addYears(i.admissionDate, k + 1), -1);
      if (ws > y1) break;
      if (we >= y0) windows.push([ws, we]);
    }

  const bestByCount = new Map<number, { cands: Cand[]; total: number }>();
  for (const [ws, we] of windows) {
    const from = [ws, y0, i.minStart ?? y0].reduce((a, b) => (a > b ? a : b));
    const cands = new Map<number, Cand[]>();
    for (const len of lengths) {
      const list: Cand[] = [];
      for (let d = from; d <= y1; d = addDays(d, 1)) {
        const end = addDays(d, len - 1);
        if (end > we || !isValidStart(d, o)) continue;
        const sp = offSpan(d, len, o);
        list.push({
          start: d,
          days: len,
          ...sp,
          s: diffDays(y0, sp.offStart),
          e: diffDays(y0, sp.offEnd),
        });
      }
      list.sort((a, b) => b.offDays - a.offDays || a.s - b.s);
      cands.set(len, list.slice(0, 60));
    }

    for (const parts of splits) {
      const lists = parts.map((p) => cands.get(p)!);
      if (lists.some((l) => l.length === 0)) continue;
      const bound = lists.map((l) => l[0].offDays);
      const rest = bound.map((_, k) => bound.slice(k + 1).reduce((s, x) => s + x, 0));
      const prev = bestByCount.get(parts.length);
      let best = prev ? prev.total : -1;
      let bestPick: Cand[] | null = null;
      const pick: Cand[] = [],
        idx: number[] = [];
      const dfs = (k: number, sum: number) => {
        if (k === parts.length) {
          if (sum > best) {
            best = sum;
            bestPick = [...pick];
          }
          return;
        }
        const list = lists[k];
        // equal-length parts: pick in increasing index to skip permutations
        for (
          let j = k > 0 && parts[k] === parts[k - 1] ? idx[k - 1] + 1 : 0;
          j < list.length;
          j++
        ) {
          const c = list[j];
          if (sum + c.offDays + rest[k] <= best) break;
          if (pick.some((p) => !(c.s - p.e > 1 || p.s - c.e > 1))) continue;
          pick.push(c);
          idx[k] = j;
          dfs(k + 1, sum + c.offDays);
          pick.pop();
        }
      };
      dfs(0, 0);
      if (bestPick) bestByCount.set(parts.length, { cands: bestPick, total: best });
    }
  }

  const weeklyRest = i.workSaturday ? 1 : 2;
  return [...bestByCount.values()]
    .map(({ cands, total }): Plan => {
      const periods = [...cands]
        .sort((a, b) => a.s - b.s)
        .map((c) => ({
          start: c.start,
          end: addDays(c.start, c.days - 1),
          days: c.days,
          offStart: c.offStart,
          offEnd: c.offEnd,
          offDays: c.offDays,
          reason: reasonOf(c, o),
        }));
      return {
        periods,
        totalOff: total,
        gain: total - periods.reduce((s, p) => s + p.days + weeklyRest, 0),
      };
    })
    .sort((a, b) => b.totalOff - a.totalOff || a.periods.length - b.periods.length);
}

function reasonOf(c: Cand, o: Opts): string {
  for (let d = c.offStart; d <= c.offEnd; d = addDays(d, 1)) {
    const name = holidayOn(d, o);
    if (name) return `emenda com ${name}`;
  }
  return '';
}

/** Returns every valid vacation start date in `year` for the main period length, sorted best-to-worst. */
export function allVacationDates(
  i: {
    year: number;
    totalDays: number;
    split?: number[];
    workSaturday: boolean;
    admissionDate?: string;
    minStart?: string;
  } & CalendarOptions,
): Plan[] {
  const city = i.city ?? 'bh';
  const o: Opts = {
    workSaturday: i.workSaturday,
    carnival: i.carnival,
    city,
    corpusChristi: i.corpusChristi,
  };
  const periodDays = i.split?.[0] ?? i.totalDays;
  if (periodDays < 5 || periodDays > 30) return [];
  const y0 = `${i.year}-01-01`,
    y1 = `${i.year}-12-31`;

  const windows: [string, string][] = [];
  if (!i.admissionDate) windows.push([y0, '9999-12-31']);
  else
    for (let k = 1; ; k++) {
      const ws = addYears(i.admissionDate, k),
        we = addDays(addYears(i.admissionDate, k + 1), -1);
      if (ws > y1) break;
      if (we >= y0) windows.push([ws, we]);
    }

  const weeklyRest = i.workSaturday ? 1 : 2;
  const seen = new Set<string>();
  const list: Plan[] = [];

  for (const [ws, we] of windows) {
    const from = [ws, y0, i.minStart ?? y0].reduce((a, b) => (a > b ? a : b));
    for (let d = from; d <= y1; d = addDays(d, 1)) {
      if (seen.has(d)) continue;
      const end = addDays(d, periodDays - 1);
      if (end > we || !isValidStart(d, o)) continue;
      seen.add(d);
      const sp = offSpan(d, periodDays, o);
      const cand: Cand = {
        start: d,
        days: periodDays,
        ...sp,
        s: diffDays(y0, sp.offStart),
        e: diffDays(y0, sp.offEnd),
      };
      list.push({
        periods: [
          {
            start: d,
            end,
            days: periodDays,
            offStart: sp.offStart,
            offEnd: sp.offEnd,
            offDays: sp.offDays,
            reason: reasonOf(cand, o),
          },
        ],
        totalOff: sp.offDays,
        gain: sp.offDays - (periodDays + weeklyRest),
      });
    }
  }

  return list.sort(
    (a, b) =>
      b.totalOff - a.totalOff ||
      b.gain - a.gain ||
      a.periods[0].start.localeCompare(b.periods[0].start),
  );
}

export type CustomPeriodsResult =
  | { ok: true; plan: Plan }
  | { ok: false; fieldErrors: Record<string, string>; splitError?: string };

/** Evaluates 1–3 user-chosen vacation periods (with optional custom start dates), filling any blank start with the best non-overlapping date in `year`. */
export function evaluateCustomPeriods(
  i: {
    year: number;
    periods: { id: string; days: number; start?: string }[];
    workSaturday: boolean;
    admissionDate?: string;
    minStart?: string;
  } & CalendarOptions,
): CustomPeriodsResult {
  const city = i.city ?? 'bh';
  const o: Opts = {
    workSaturday: i.workSaturday,
    carnival: i.carnival,
    city,
    corpusChristi: i.corpusChristi,
  };
  const fieldErrors: Record<string, string> = {};

  const fixed: { id: string; cand: Cand }[] = [];
  const open: { id: string; days: number }[] = [];

  for (const p of i.periods) {
    const start = p.start?.trim();
    if (!start) {
      open.push({ id: p.id, days: p.days });
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) {
      fieldErrors[p.id] = 'Informe uma data válida.';
      continue;
    }
    const error = startDateError(start, o);
    if (error) {
      fieldErrors[p.id] = error;
      continue;
    }
    const sp = offSpan(start, p.days, o);
    fixed.push({
      id: p.id,
      cand: {
        start,
        days: p.days,
        ...sp,
        s: diffDays(`${i.year}-01-01`, sp.offStart),
        e: diffDays(`${i.year}-01-01`, sp.offEnd),
      },
    });
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const sortedFixed = [...fixed].sort((a, b) => a.cand.start.localeCompare(b.cand.start));
  for (let k = 1; k < sortedFixed.length; k++) {
    const prev = sortedFixed[k - 1].cand;
    const curr = sortedFixed[k].cand;
    if (!(curr.s - prev.e > 1 || prev.s - curr.e > 1)) {
      return {
        ok: false,
        fieldErrors: {},
        splitError:
          'Os períodos escolhidos se sobrepõem ou ficam colados. Deixe um intervalo entre eles.',
      };
    }
  }

  const chosenCands: Cand[] = sortedFixed.map((x) => x.cand);
  for (const op of open) {
    const candidates = allVacationDates({
      year: i.year,
      totalDays: op.days,
      workSaturday: i.workSaturday,
      carnival: i.carnival,
      corpusChristi: i.corpusChristi,
      city,
      admissionDate: i.admissionDate,
      minStart: i.minStart,
    });
    const pick = candidates.find((pl) => {
      const p = pl.periods[0];
      const s = diffDays(`${i.year}-01-01`, p.offStart);
      const e = diffDays(`${i.year}-01-01`, p.offEnd);
      return chosenCands.every((c) => s - c.e > 1 || c.s - e > 1);
    });
    if (!pick) {
      return {
        ok: false,
        fieldErrors: {},
        splitError:
          'Não foi possível encaixar os períodos restantes sem sobrepor as datas escolhidas.',
      };
    }
    const p = pick.periods[0];
    chosenCands.push({
      start: p.start,
      days: p.days,
      offStart: p.offStart,
      offEnd: p.offEnd,
      offDays: p.offDays,
      s: diffDays(`${i.year}-01-01`, p.offStart),
      e: diffDays(`${i.year}-01-01`, p.offEnd),
    });
  }

  const weeklyRest = i.workSaturday ? 1 : 2;
  const periods: Period[] = [...chosenCands]
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((c) => ({
      start: c.start,
      end: addDays(c.start, c.days - 1),
      days: c.days,
      offStart: c.offStart,
      offEnd: c.offEnd,
      offDays: c.offDays,
      reason: reasonOf(c, o),
    }));

  const totalOff = periods.reduce((s, p) => s + p.offDays, 0);
  const gain = totalOff - periods.reduce((s, p) => s + p.days + weeklyRest, 0);

  return { ok: true, plan: { periods, totalOff, gain } };
}

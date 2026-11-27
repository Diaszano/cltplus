import { addDays, diffDays, weekday } from './dates';
import { holidaysBH } from './holidays';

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
type Opts = { workSaturday: boolean; carnival: boolean };

const memo = new Map<string, Map<string, string>>();
const holidaysOf = (iso: string, carnival: boolean) => {
  const year = Number(iso.slice(0, 4));
  const key = `${year}|${carnival}`;
  if (!memo.has(key)) memo.set(key, holidaysBH(year, { carnival }));
  return memo.get(key)!;
};

export function isRestDay(iso: string, o: Opts): boolean {
  const wd = weekday(iso);
  return wd === 0 || (wd === 6 && !o.workSaturday) || holidaysOf(iso, o.carnival).has(iso);
}

// art. 134 §3º: não pode começar nos dois dias que antecedem feriado ou descanso semanal
export const isValidStart = (iso: string, o: Opts) =>
  !isRestDay(iso, o) && !isRestDay(addDays(iso, 1), o) && !isRestDay(addDays(iso, 2), o);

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

// art. 134 §1º: 1-3 parts, each >= 5, largest >= 14 when totalDays >= 14; remaining balance 5..13 allows 1-2 parts >= 5
export const isLegalSplit = (totalDays: number, parts: number[]) => {
  if (!Number.isInteger(totalDays) || totalDays < 5 || totalDays > 30) return false;
  if (!parts.length || !parts.every((n) => Number.isInteger(n) && n >= 5)) return false;
  if (parts.reduce((s, n) => s + n, 0) !== totalDays) return false;
  if (totalDays >= 14) return parts.length <= 3 && Math.max(...parts) >= 14;
  return parts.length <= 2;
};

function splitsOf(total: number): number[][] {
  const out: number[][] = [];
  if (total < 5) return out;
  if (total < 14) {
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

export function bestVacationPlans(i: {
  year: number;
  totalDays: number;
  split?: number[];
  workSaturday: boolean;
  carnival: boolean;
  admissionDate?: string;
  /** earliest allowed start (the page passes today + 30 days, art. 135 notice) */
  minStart?: string;
}): Plan[] {
  const o = { workSaturday: i.workSaturday, carnival: i.carnival };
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
          reason: reasonOf(c, o.carnival),
        }));
      return {
        periods,
        totalOff: total,
        gain: total - periods.reduce((s, p) => s + p.days + weeklyRest, 0),
      };
    })
    .sort((a, b) => b.totalOff - a.totalOff || a.periods.length - b.periods.length);
}

function reasonOf(c: Cand, carnival: boolean): string {
  for (let d = c.offStart; d <= c.offEnd; d = addDays(d, 1)) {
    const name = holidaysOf(d, carnival).get(d);
    if (name) return `emenda com ${name}`;
  }
  return '';
}

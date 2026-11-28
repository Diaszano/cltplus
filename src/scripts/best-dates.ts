import {
  allVacationDates,
  bestVacationPlans,
  evaluateCustomPeriods,
  isRestDay,
  type Period,
  type Plan,
} from '../lib/calendar/best-dates';
import { holidayOn, type CalendarOptions, type HolidayCity } from '../lib/calendar/holidays';
import { addDays, diffDays, MONTHS, weekday } from '../lib/calendar/dates';
import { calcVacationMonth } from '../lib/vacation-month';
import { formatBRL, parseBRL } from '../lib/money';
import { validateBestDatesForm } from '../lib/validation';
import { formatField, setFieldError, syncErrors, todayISO } from './form';
import { readSharedProfile, updateSharedProfile } from './persist';

const form = document.getElementById('best-form') as HTMLFormElement;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const [
  days,
  p1,
  p2,
  p3,
  p1Start,
  p2Start,
  p3Start,
  carnival,
  saturday,
  admission,
  custom,
  year0,
  year1,
  calcSalaryToggle,
  simSalary,
  simDeps,
  simPayday,
  simDecimo,
] = [
  'dias',
  'p1',
  'p2',
  'p3',
  'p1-inicio',
  'p2-inicio',
  'p3-inicio',
  'carnaval',
  'sabado',
  'admissao',
  'divisao-custom',
  'ano-0',
  'ano-1',
  'calc-salario-ferias',
  'sim-salario',
  'sim-dependentes',
  'sim-pagamento',
  'sim-decimo',
].map((id) => $<HTMLInputElement>(id));
const corpusChristi = $<HTMLInputElement>('corpus-christi');
const citySelect = $<HTMLSelectElement>('cidade');
const pickerEl = $('custom-picker');
const pickerActions = $('picker-actions');
const savePeriodBtn = $<HTMLButtonElement>('save-period-btn');
const clearPeriodsBtn = $<HTMLButtonElement>('clear-periods-btn');

const touched = new Set<string>();
let shown = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;
let activePeriodIdx: number | null = null;
let previewPlan: Plan | null = null;

const MSG_NONE = 'Não há datas possíveis com esses dados. Confira a data de admissão.';
const EMPTY = 'Preencha os dados para ver as melhores datas.';
const STORAGE_KEY = 'cltplus:best-dates:v1';

const calendarOptions = (): CalendarOptions & { city: HolidayCity } => ({
  city: (citySelect.value || 'bh') as HolidayCity,
  carnival: carnival.checked,
  corpusChristi: corpusChristi.checked,
});

type SavedState = {
  year?: string;
  dias?: string;
  cidade?: string;
  divisao?: 'auto' | 'custom';
  p1?: string;
  p2?: string;
  p3?: string;
  p1Start?: string;
  p2Start?: string;
  p3Start?: string;
  carnaval?: boolean;
  sabado?: boolean;
  admissao?: string;
  activePeriodIdx?: number | null;
  calcSalario?: boolean;
  simSalario?: string;
  simDependentes?: string;
  simPagamento?: string;
  simDecimo?: boolean;
};

function saveState() {
  try {
    const state: SavedState = {
      year: (year1.checked ? year1 : year0).value,
      dias: days.value,
      cidade: citySelect.value,
      divisao: custom.checked ? 'custom' : 'auto',
      p1: p1.value,
      p2: p2.value,
      p3: p3.value,
      p1Start: p1Start.value,
      p2Start: p2Start.value,
      p3Start: p3Start.value,
      carnaval: carnival.checked,
      sabado: saturday.checked,
      admissao: admission.value,
      activePeriodIdx,
      calcSalario: calcSalaryToggle.checked,
      simSalario: simSalary.value,
      simDependentes: simDeps.value,
      simPagamento: simPayday.value,
      simDecimo: simDecimo.checked,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateSharedProfile({
      salario: simSalary.value,
      dependentes: simDeps.value,
      pagamento: simPayday.value,
      cidade: citySelect.value,
      carnaval: carnival.checked,
      'corpus-christi': corpusChristi.checked,
      sabado: saturday.checked,
      admissao: admission.value,
    });
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function restoreState() {
  let hasExplicitCalcSalario = false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as SavedState;
      if (s.year === year0.value) year0.checked = true;
      else if (s.year === year1.value) year1.checked = true;
      if (typeof s.dias === 'string') days.value = s.dias;
      if (s.cidade && [...citySelect.options].some((o) => o.value === s.cidade)) {
        citySelect.value = s.cidade;
      }
      if (s.divisao === 'custom') {
        custom.checked = true;
      } else if (s.divisao === 'auto') {
        const autoRadio = form.querySelector<HTMLInputElement>(
          'input[name="divisao"][value="auto"]',
        );
        if (autoRadio) autoRadio.checked = true;
      }
      if (typeof s.p1 === 'string') p1.value = s.p1;
      if (typeof s.p2 === 'string') p2.value = s.p2;
      if (typeof s.p3 === 'string') p3.value = s.p3;
      if (typeof s.p1Start === 'string') p1Start.value = s.p1Start;
      if (typeof s.p2Start === 'string') p2Start.value = s.p2Start;
      if (typeof s.p3Start === 'string') p3Start.value = s.p3Start;
      if (typeof s.carnaval === 'boolean') carnival.checked = s.carnaval;
      if (typeof s.sabado === 'boolean') saturday.checked = s.sabado;
      if (typeof s.admissao === 'string') admission.value = s.admissao;
      if (typeof s.activePeriodIdx === 'number' || s.activePeriodIdx === null) {
        activePeriodIdx = s.activePeriodIdx;
      }
      if (typeof s.calcSalario === 'boolean') {
        calcSalaryToggle.checked = s.calcSalario;
        hasExplicitCalcSalario = true;
      }
      if (typeof s.simSalario === 'string') simSalary.value = s.simSalario;
      if (typeof s.simDependentes === 'string') simDeps.value = s.simDependentes;
      if (typeof s.simPagamento === 'string') simPayday.value = s.simPagamento;
      if (typeof s.simDecimo === 'boolean') simDecimo.checked = s.simDecimo;
    }
  } catch {
    // ignore malformed stored state
  }

  const profile = readSharedProfile();
  if (typeof profile.salario === 'string') {
    simSalary.value = profile.salario;
    if (!hasExplicitCalcSalario && profile.salario.trim() !== '') {
      calcSalaryToggle.checked = true;
    }
  }
  if (typeof profile.dependentes === 'string') simDeps.value = profile.dependentes;
  if (typeof profile.pagamento === 'string') simPayday.value = profile.pagamento;
  if (typeof profile.sabado === 'boolean') saturday.checked = profile.sabado;
  if (profile.cidade && [...citySelect.options].some((o) => o.value === profile.cidade)) {
    citySelect.value = profile.cidade;
  }
  if (typeof profile.carnaval === 'boolean') carnival.checked = profile.carnaval;
  if (typeof profile['corpus-christi'] === 'boolean')
    corpusChristi.checked = profile['corpus-christi'];
  if (typeof profile.admissao === 'string') admission.value = profile.admissao;
}

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  return e;
};
const gainText = (gain: number, suffix: string) => `+${Math.max(gain, 0)} ${suffix}`;

// Years from the LOCAL date; after October the next year is the default.
const now = new Date();
const thisYear = now.getFullYear();
[year0, year1].forEach((r, k) => {
  r.value = String(thisYear + k);
  r.nextElementSibling!.textContent = r.value;
});
(now.getMonth() >= 10 ? year1 : year0).checked = true;

function renderCalendar(
  plan: Plan,
  opts: CalendarOptions & { workSaturday: boolean; city: HolidayCity },
  periodIndex = 0,
) {
  const idx = Math.min(periodIndex, plan.periods.length - 1);
  const p = plan.periods[idx];
  const cal = $('best-cal');
  cal.querySelector('[data-cal-title]')!.textContent =
    `${MONTHS[+p.offStart.slice(5, 7) - 1].replace(/^./, (c) => c.toUpperCase())} ${p.offStart.slice(0, 4)} · ${idx + 1}º período`;

  const tabs = cal.querySelector<HTMLElement>('[data-cal-tabs]')!;
  if (plan.periods.length > 1) {
    tabs.hidden = false;
    tabs.replaceChildren(
      ...plan.periods.map((_, k) => {
        const b = mk('button', 'cal-tab', `${k + 1}º`) as HTMLButtonElement;
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(k === idx));
        b.setAttribute('aria-label', `Ver ${k + 1}º período no calendário`);
        b.addEventListener('click', () => renderCalendar(plan, opts, k));
        return b;
      }),
    );
  } else {
    tabs.hidden = true;
    tabs.replaceChildren();
  }

  const first = addDays(p.offStart, -weekday(p.offStart));
  const last = addDays(p.offEnd, 6 - weekday(p.offEnd));
  const cells: HTMLElement[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const name = `${+d.slice(8, 10)} de ${MONTHS[+d.slice(5, 7) - 1]}`;
    const inOff = d >= p.offStart && d <= p.offEnd;
    const holiday = holidayOn(d, opts);
    const num = mk('span', '', String(+d.slice(8, 10)));
    num.setAttribute('aria-hidden', 'true');
    let cls = '',
      label = name;
    if (d >= p.start && d <= p.end) {
      cls = 'is-vac';
      label = `${name}, férias`;
    } else if (inOff && holiday) {
      cls = 'is-hol';
      label = `${name}, ${holiday}, folga`;
    } else if (inOff && isRestDay(d, opts)) {
      cls = 'is-wkd';
      label = `${name}, fim de semana, folga`;
    }
    const li = mk('li', cls);
    li.append(num, mk('span', 'vh', label));
    cells.push(li);
  }
  cal.querySelector('[data-cal-days]')!.replaceChildren(...cells);
}

function showPlanInCard(
  plan: Plan,
  badgeText: string,
  opts: CalendarOptions & { workSaturday: boolean; city: HolidayCity },
) {
  $('best-badge').textContent = badgeText;
  const gain = $('best-gain');
  gain.textContent = gainText(plan.gain, 'dias a mais');
  gain.classList.toggle('is-zero', plan.gain <= 0);
  $('best-total').textContent = `${plan.totalOff} dias de folga`;
  const used = plan.periods.reduce((s, x) => s + x.days, 0);
  const extraInfo =
    plan.gain > 0
      ? ` (+${plan.gain} ${plan.gain === 1 ? 'dia a mais' : 'dias a mais'} além das férias e fins de semana)`
      : '';
  $('best-sub').textContent =
    used < 14
      ? `usando ${used} dias de férias (saldo restante — exige outro período de 14+ dias no mesmo ciclo), em ${plural(plan.periods.length, 'período', 'períodos')}${extraInfo}`
      : `usando ${used} dias de férias, em ${plural(plan.periods.length, 'período', 'períodos')}${extraInfo}`;
  $('best-periods').replaceChildren(
    ...plan.periods.map((p, k) => {
      const li = mk('li', 'period');
      const row = mk('div', 'period__row');
      row.append(
        mk('span', 'period__dates', `${k + 1}º · ${dm(p.start)} a ${dm(p.end)}`),
        mk('span', 'period__days', `${p.days} dias de férias`),
      );
      li.append(
        row,
        mk('span', 'period__off', `${p.offDays} dias de folga${p.reason ? ` · ${p.reason}` : ''}`),
      );
      return li;
    }),
  );
  renderCalendar(plan, opts, 0);
  renderSalaryMonths(plan);
}

function renderSalaryMonths(plan: Plan | null) {
  const simFields = $('salary-sim-fields');
  const card = $('salary-months-card');
  const listEl = $('salary-months-list');
  const enabled = calcSalaryToggle.checked;
  simFields.hidden = !enabled;
  if (!enabled || !plan || !plan.periods.length) {
    card.hidden = true;
    listEl.replaceChildren();
    return;
  }

  const salary = parseBRL(simSalary.value);
  const deps = simDeps.value.trim() === '' ? 0 : parseBRL(simDeps.value);
  const payday = parseBRL(simPayday.value);
  if (
    salary === null ||
    salary <= 0 ||
    deps === null ||
    deps < 0 ||
    !Number.isInteger(deps) ||
    payday === null ||
    !Number.isInteger(payday) ||
    payday < 1 ||
    payday > 10
  ) {
    card.hidden = false;
    listEl.replaceChildren(
      mk(
        'p',
        'timeline-empty',
        'Informe um salário bruto, dependentes e dia útil (1 a 10) válidos.',
      ),
    );
    return;
  }

  card.hidden = false;
  listEl.replaceChildren(
    ...plan.periods.map((p, k) => {
      const group = mk('div', 'salary-months-group');
      group.append(
        mk(
          'h3',
          'salary-months-group__title',
          `${k + 1}º período · ${dm(p.start)} a ${dm(p.end)} (${p.days} dias)`,
        ),
      );
      const r = calcVacationMonth({
        salary,
        start: p.start,
        days: p.days,
        soldDays: 0,
        dependents: deps,
        payday,
        advanceThirteenth: simDecimo.checked,
        calendar: calendarOptions(),
      });
      const ol = mk('ol', 'timeline');
      ol.replaceChildren(
        ...r.events.map((e) => {
          const day = +e.date.slice(8, 10),
            mi = +e.date.slice(5, 7) - 1;
          const pos = e.title === 'Pagamento das férias';
          const li = document.createElement('li');
          const badge = mk('div', 'timeline__badge');
          badge.setAttribute('aria-hidden', 'true');
          badge.append(
            mk('b', '', String(day).padStart(2, '0')),
            mk('span', '', MONTHS[mi].slice(0, 3).toUpperCase()),
          );
          const body = mk('div', 'timeline__body');
          body.setAttribute('aria-hidden', 'true');
          body.append(
            mk('span', 'timeline__title', e.title),
            mk('span', pos ? 'timeline__amount pos' : 'timeline__amount', formatBRL(e.amount)),
            mk('span', 'timeline__detail', e.detail),
          );
          const vh = mk(
            'span',
            'vh',
            `${day} de ${MONTHS[mi]}: ${e.title}, ${formatBRL(e.amount)}. ${e.detail}`,
          );
          li.append(badge, body, vh);
          return li;
        }),
      );
      group.append(ol);
      return group;
    }),
  );
}

function renderCustomFlow(
  year: number,
  split: number[],
  opts: CalendarOptions & { workSaturday: boolean; city: HolidayCity },
  admissionDate: string | undefined,
  minStart: string,
) {
  const startInputs = [p1Start, p2Start, p3Start].slice(0, split.length);
  const savedPeriods: (Period | null)[] = split.map(() => null);
  const fieldErrs = new Map<string, string>();

  startInputs.forEach((inp, idx) => {
    const val = inp.value.trim();
    if (!val) return;
    const single = evaluateCustomPeriods({
      year,
      periods: [{ id: inp.id, days: split[idx], start: val }],
      workSaturday: opts.workSaturday,
      carnival: opts.carnival,
      corpusChristi: opts.corpusChristi,
      city: opts.city,
    });
    if (!single.ok) {
      Object.entries(single.fieldErrors).forEach(([id, msg]) => {
        touched.add(id);
        fieldErrs.set(id, msg);
      });
    } else {
      savedPeriods[idx] = single.plan.periods[0];
    }
  });

  if (fieldErrs.size > 0) {
    pickerEl.hidden = true;
    pickerActions.hidden = true;
    $('best-empty').hidden = false;
    $('best-empty').textContent = 'Corrija as datas escolhidas para continuar.';
    $('best-body').hidden = true;
    $('options').replaceChildren();
    shown = syncErrors(fieldErrs, touched, shown);
    return;
  }

  // Pick active period: keep user choice if valid, else first empty slot
  const firstPending = savedPeriods.findIndex((p) => p === null);
  if (activePeriodIdx === null || activePeriodIdx >= split.length) {
    activePeriodIdx = firstPending;
  }

  const allSaved = firstPending === -1 && activePeriodIdx === -1;

  // Render stepper slots
  pickerEl.hidden = false;
  pickerEl.replaceChildren(
    ...split.map((d, idx) => {
      const saved = savedPeriods[idx];
      const isActive = idx === activePeriodIdx;
      const btn = mk(
        'button',
        `picker-step${isActive ? ' picker-step--active' : saved ? ' picker-step--done' : ''}`,
      ) as HTMLButtonElement;
      btn.type = 'button';

      const head = mk('span', 'picker-step__head');
      head.append(
        mk('span', '', `${idx + 1}º período · ${d}d`),
        mk('span', '', isActive ? 'Escolhendo' : saved ? 'Salvo' : 'Aguardando'),
      );

      const val = mk(
        'span',
        'picker-step__val',
        saved ? `${dm(saved.start)} a ${dm(saved.end)}` : 'Selecione uma opção abaixo',
      );
      const sub = mk(
        'span',
        'picker-step__sub',
        saved ? `${saved.offDays} dias de folga · clique para alterar` : 'Sem data salva',
      );

      btn.append(head, val, sub);
      btn.addEventListener('click', () => {
        activePeriodIdx = idx;
        previewPlan = null;
        update();
      });
      return btn;
    }),
  );

  // If all periods are saved and user is not editing any specific slot
  if (allSaved) {
    const finalRes = evaluateCustomPeriods({
      year,
      periods: split.map((d, idx) => ({
        id: startInputs[idx].id,
        days: d,
        start: startInputs[idx].value,
      })),
      workSaturday: opts.workSaturday,
      carnival: opts.carnival,
      corpusChristi: opts.corpusChristi,
      city: opts.city,
      admissionDate,
      minStart,
    });

    if (!finalRes.ok) {
      pickerActions.hidden = true;
      $('best-empty').hidden = false;
      $('best-empty').textContent =
        finalRes.splitError ?? 'As datas escolhidas se sobrepõem. Altere um dos períodos acima.';
      $('best-body').hidden = true;
      setFieldError('split', finalRes.splitError ?? null);
      $('options').replaceChildren();
      return;
    }

    if ($('results-title').textContent !== `Soma dos seus períodos em ${year}`) {
      $('results-title').textContent = `Soma dos seus períodos em ${year}`;
    }
    $('best-empty').hidden = true;
    $('best-body').hidden = false;
    pickerActions.hidden = false;
    savePeriodBtn.hidden = true;
    clearPeriodsBtn.hidden = false;

    showPlanInCard(finalRes.plan, 'Todos os períodos salvos', opts);

    // Show automatic suggestion below for comparison
    const auto = bestVacationPlans({
      year,
      totalDays: split.reduce((s, x) => s + x, 0),
      split,
      workSaturday: opts.workSaturday,
      carnival: opts.carnival,
      corpusChristi: opts.corpusChristi,
      city: opts.city,
      admissionDate,
      minStart,
    })[0];

    const items: HTMLElement[] = [];
    if (auto) {
      const li = mk('li', 'card option');
      const left = mk('div', 'option__main');
      left.append(
        mk(
          'span',
          'option__title',
          `Sugestão automática do site · ${plural(auto.periods.length, 'período', 'períodos')}`,
        ),
        mk(
          'span',
          'option__sub',
          auto.periods.map((p) => `${dm(p.start)} a ${dm(p.end)} (${p.days}d)`).join(' · '),
        ),
      );
      const right = mk('div', 'option__side');
      right.append(
        mk('span', 'option__total', `${auto.totalOff} dias`),
        mk(
          'span',
          auto.gain > 0 ? 'option__gain' : 'option__gain is-zero',
          gainText(auto.gain, 'a mais'),
        ),
      );
      li.append(left, right);
      items.push(li);
    }
    $('options').replaceChildren(...items);
    setFieldError('split', null);
    shown = syncErrors(new Map(), touched, shown);
    return;
  }

  // Choosing mode for activePeriodIdx
  const targetIdx = activePeriodIdx === -1 ? 0 : activePeriodIdx;
  const targetDays = split[targetIdx];
  const otherSaved = savedPeriods
    .map((p, idx) => (idx !== targetIdx && p ? p : null))
    .filter((p): p is Period => p !== null);

  const rawCandidates = allVacationDates({
    year,
    totalDays: targetDays,
    workSaturday: opts.workSaturday,
    carnival: opts.carnival,
    corpusChristi: opts.corpusChristi,
    city: opts.city,
    admissionDate,
    minStart,
  }).filter((pl) => {
    const p = pl.periods[0];
    if (pl.totalOff <= p.days) return false;
    const s = diffDays(`${year}-01-01`, p.offStart);
    const e = diffDays(`${year}-01-01`, p.offEnd);
    return otherSaved.every((o) => {
      const os = diffDays(`${year}-01-01`, o.offStart);
      const oe = diffDays(`${year}-01-01`, o.offEnd);
      return s - oe > 1 || os - e > 1;
    });
  });

  const title = `Escolha o ${targetIdx + 1}º período (${targetDays} dias)`;
  if ($('results-title').textContent !== title) $('results-title').textContent = title;

  if (!rawCandidates.length) {
    pickerActions.hidden = true;
    $('best-empty').hidden = false;
    $('best-empty').textContent =
      'Não há datas com ganho de folga disponíveis para este período sem sobrepor os demais.';
    $('best-body').hidden = true;
    $('options').replaceChildren();
    return;
  }

  const currentPreview =
    previewPlan && rawCandidates.some((c) => c.periods[0].start === previewPlan!.periods[0].start)
      ? previewPlan
      : rawCandidates[0];
  previewPlan = currentPreview;

  $('best-empty').hidden = true;
  $('best-body').hidden = false;
  pickerActions.hidden = false;
  savePeriodBtn.hidden = false;
  savePeriodBtn.textContent = `Salvar no ${targetIdx + 1}º período`;
  clearPeriodsBtn.hidden = savedPeriods.every((p) => p === null);

  const saveDateToActive = (startIso: string) => {
    startInputs[targetIdx].value = startIso;
    previewPlan = null;
    const nextPending = split.findIndex((_, i) => i !== targetIdx && !startInputs[i].value.trim());
    activePeriodIdx = nextPending === -1 ? -1 : nextPending;
    update();
  };

  savePeriodBtn.onclick = () => saveDateToActive(currentPreview.periods[0].start);

  showPlanInCard(currentPreview, `Prévia · ${targetIdx + 1}º período`, opts);

  const items: HTMLElement[] = [
    mk(
      'li',
      'options__heading',
      `${rawCandidates.length} opções disponíveis para o ${targetIdx + 1}º período (da melhor para a pior)`,
    ),
  ];

  rawCandidates.forEach((plan, idx) => {
    const p = plan.periods[0];
    const li = mk('li', 'card option option--with-save');
    const btn = mk('button', 'option__btn') as HTMLButtonElement;
    btn.type = 'button';
    if (p.start === currentPreview.periods[0].start) btn.setAttribute('aria-pressed', 'true');

    const left = mk('div', 'option__main');
    left.append(
      mk('span', 'option__title', `${idx + 1}º · ${dm(p.start)} a ${dm(p.end)}`),
      mk(
        'span',
        'option__sub',
        p.reason ? `${p.days} dias · ${p.reason}` : `${p.days} dias de férias`,
      ),
    );
    const right = mk('div', 'option__side');
    right.append(
      mk('span', 'option__total', `${plan.totalOff} dias`),
      mk(
        'span',
        plan.gain > 0 ? 'option__gain' : 'option__gain is-zero',
        gainText(plan.gain, 'de folga'),
      ),
    );
    btn.append(left, right);
    btn.addEventListener('click', () => {
      previewPlan = plan;
      $('options')
        .querySelectorAll('.option__btn[aria-pressed="true"]')
        .forEach((el) => el.removeAttribute('aria-pressed'));
      btn.setAttribute('aria-pressed', 'true');
      showPlanInCard(plan, `Prévia · ${targetIdx + 1}º período`, opts);
    });

    const saveBtn = mk('button', 'option__save', 'Salvar') as HTMLButtonElement;
    saveBtn.type = 'button';
    saveBtn.setAttribute(
      'aria-label',
      `Salvar ${dm(p.start)} a ${dm(p.end)} no ${targetIdx + 1}º período`,
    );
    saveBtn.addEventListener('click', () => saveDateToActive(p.start));

    li.append(btn, saveBtn);
    items.push(li);
  });

  $('options').replaceChildren(...items);
  setFieldError('split', null);
  shown = syncErrors(new Map(), touched, shown);
}

function renderAutoPlans(
  year: number,
  plans: Plan[] | null,
  allDates: Plan[],
  message: string,
  opts: CalendarOptions & { workSaturday: boolean; city: HolidayCity },
) {
  pickerEl.hidden = true;
  pickerActions.hidden = true;
  const title = `Melhores opções para ${year}`;
  if ($('results-title').textContent !== title) $('results-title').textContent = title;
  const best = plans?.[0] ?? allDates[0];
  $('best-empty').hidden = !!best;
  $('best-empty').textContent = best ? '' : message;
  $('best-body').hidden = !best;
  if (!best) {
    $('options').replaceChildren();
    return;
  }

  showPlanInCard(best, 'Melhor opção', opts);

  const items: HTMLElement[] = [];

  if (plans && plans.length > 1) {
    plans.slice(1).forEach((plan, k) => {
      const li = mk('li', 'card option');
      const left = mk('div', 'option__main');
      left.append(
        mk(
          'span',
          'option__title',
          `Opção ${k + 2} · ${plural(plan.periods.length, 'período', 'períodos')}`,
        ),
        mk(
          'span',
          'option__sub',
          plan.periods.length === 1
            ? 'Mais simples de pedir ao RH'
            : `${plan.periods.map((p) => `${dm(p.start)} a ${dm(p.end)}`).join(' · ')} (${plan.periods.map((p) => p.days).join(' + ')} dias de férias)`,
        ),
      );
      const right = mk('div', 'option__side');
      right.append(
        mk('span', 'option__total', `${plan.totalOff} dias`),
        mk(
          'span',
          plan.gain > 0 ? 'option__gain' : 'option__gain is-zero',
          gainText(plan.gain, 'de folga'),
        ),
      );
      li.append(left, right);
      items.push(li);
    });
  }

  const filteredDates = allDates.filter((plan) => plan.totalOff > plan.periods[0].days);
  if (filteredDates.length > 0) {
    items.push(
      mk(
        'li',
        'options__heading',
        `Todas as ${filteredDates.length} datas disponíveis em ${year} (da melhor para a pior)`,
      ),
    );

    filteredDates.forEach((plan, idx) => {
      const p = plan.periods[0];
      const li = mk('li', 'card option option--selectable');
      const btn = mk('button', 'option__btn') as HTMLButtonElement;
      btn.type = 'button';
      if (idx === 0) btn.setAttribute('aria-pressed', 'true');

      const left = mk('div', 'option__main');
      left.append(
        mk('span', 'option__title', `${idx + 1}º · ${dm(p.start)} a ${dm(p.end)}`),
        mk(
          'span',
          'option__sub',
          p.reason ? `${p.days} dias de férias · ${p.reason}` : `${p.days} dias de férias`,
        ),
      );
      const right = mk('div', 'option__side');
      right.append(
        mk('span', 'option__total', `${plan.totalOff} dias`),
        mk(
          'span',
          plan.gain > 0 ? 'option__gain' : 'option__gain is-zero',
          gainText(plan.gain, 'de folga'),
        ),
      );
      btn.append(left, right);
      btn.addEventListener('click', () => {
        $('options')
          .querySelectorAll('.option__btn[aria-pressed="true"]')
          .forEach((el) => el.removeAttribute('aria-pressed'));
        btn.setAttribute('aria-pressed', 'true');
        showPlanInCard(plan, `${idx + 1}ª opção`, opts);
      });
      li.append(btn);
      items.push(li);
    });
  }

  $('options').replaceChildren(...items);
}

function update() {
  const isCustom = custom.checked;
  $('split').hidden = !isCustom;
  saveState();
  const year = Number((year1.checked ? year1 : year0).value);
  const opts = { workSaturday: saturday.checked, ...calendarOptions() };
  const res = validateBestDatesForm(
    {
      dias: days.value,
      isCustom,
      p1: p1.value,
      p2: p2.value,
      p3: p3.value,
      admissao: admission.value,
    },
    thisYear + 1,
  );

  [p1Start.id, p2Start.id, p3Start.id].forEach((id) => setFieldError(id, null));

  if (!res.ok) {
    renderAutoPlans(year, null, [], res.splitError ?? EMPTY, opts);
    renderSalaryMonths(null);
    setFieldError('split', res.splitError);
    shown = syncErrors(res.errors, touched, shown);
    return;
  }

  const minStart = addDays(todayISO(), 30);

  if (isCustom && res.data.split) {
    renderCustomFlow(year, res.data.split, opts, res.data.admissionDate, minStart);
    return;
  }

  const planInput = {
    year,
    totalDays: res.data.totalDays,
    split: res.data.split,
    workSaturday: opts.workSaturday,
    carnival: opts.carnival,
    corpusChristi: opts.corpusChristi,
    city: opts.city,
    admissionDate: res.data.admissionDate,
    minStart,
  };
  const plans = bestVacationPlans(planInput);
  const allDates = allVacationDates(planInput);
  renderAutoPlans(year, plans, allDates, MSG_NONE, opts);
  setFieldError('split', null);
  shown = syncErrors(new Map(), touched, shown);
}

clearPeriodsBtn.addEventListener('click', () => {
  [p1Start, p2Start, p3Start].forEach((el) => {
    el.value = '';
  });
  activePeriodIdx = 0;
  previewPlan = null;
  update();
});

[year0, year1].forEach((y) =>
  y.addEventListener('change', () => {
    [p1Start, p2Start, p3Start].forEach((el) => {
      el.value = '';
    });
    activePeriodIdx = 0;
    previewPlan = null;
  }),
);

// the split message describes each period input too
[p1, p2, p3].forEach((i) => i.setAttribute('aria-describedby', `${i.id}-msg split-msg`));

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', (e) => {
  clearTimeout(timer);
  if ((e.target as HTMLInputElement).matches('input[type=text]')) timer = setTimeout(update, 250);
  else update();
});
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text]') || t.type === 'date') {
    if (t.matches('input[type=text]')) formatField(t);
    touched.add(t.id);
    clearTimeout(timer);
    update();
  }
});
form.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.matches('input[type=text]')) {
    formatField(t);
    touched.add(t.id);
    clearTimeout(timer);
    update();
  }
});
[admission, p1Start, p2Start, p3Start].forEach((el) =>
  el.addEventListener('change', () => {
    touched.add(el.id);
    clearTimeout(timer);
    if (el === p1Start || el === p2Start || el === p3Start) {
      activePeriodIdx = null;
      previewPlan = null;
    }
    update();
  }),
);
citySelect.addEventListener('change', () => {
  clearTimeout(timer);
  update();
});
restoreState();
update();

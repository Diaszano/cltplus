import { canEstimate } from '../lib/tables';
import { missingTaxRules, showTaxSources } from './tax-period';
import { calcTermination, type NoticeType, type TerminationReason } from '../lib/termination';
import { formatBRL } from '../lib/money';
import { validateTerminationForm } from '../lib/validation';
import {
  formatField,
  showResult,
  signedBRL,
  syncErrors,
  todayISO,
  updateTableNote,
  type ResultRow,
} from './form';
import { initFormPersistence, restoreForm } from './persist';

const form = document.getElementById('term-form') as HTMLFormElement;
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const [salary, admission, termination, accruedVac, thirteenthAdv, fgtsBalance, deps, alimony] = [
  'salario',
  'admissao',
  'demissao',
  'ferias-vencidas',
  'adiantamento-13',
  'saldo-fgts',
  'dependentes',
  'pensao',
].map(el);
const reasonSelect = document.getElementById('motivo') as HTMLSelectElement;
const noticeField = document.getElementById('aviso-field') as HTMLElement;
const noticeHint = document.getElementById('aviso-hint') as HTMLElement;
const fgtsRowsEl = document.getElementById('fgts-rows') as HTMLElement;

const touched = new Set<string>();
let shown = new Set<string>();

// Default dates: 2 years ago -> today
const today = todayISO();
const todayY = Number(today.slice(0, 4));
admission.value = `${todayY - 2}${today.slice(4)}`;
termination.value = today;

const MSG_FIX = 'Corrija os campos marcados para ver o resultado.';

function selectedNotice(): NoticeType {
  const checked = form.querySelector<HTMLInputElement>('input[name="aviso"]:checked');
  const val = checked?.value;
  return val === 'trabalhado' || val === 'dispensado' ? val : 'indenizado';
}

function renderFgtsRows(rows: ResultRow[]) {
  const nodes = rows.map((r) => {
    const div = document.createElement('div');
    div.className = r.strong ? 'result-row result-row--strong' : 'result-row';
    const dt = document.createElement('dt');
    dt.textContent = r.label;
    const dd = document.createElement('dd');
    dd.textContent = r.value;
    if (r.tone) dd.className = r.tone;
    div.append(dt, dd);
    if (r.sub) {
      const sub = document.createElement('p');
      sub.className = 'result-row__sub';
      sub.textContent = r.sub;
      div.append(sub);
    }
    return div;
  });
  fgtsRowsEl.replaceChildren(...nodes);
}

function syncNoticeUI(reason: TerminationReason) {
  noticeField.hidden = reason === 'justa-causa';
  if (reason === 'pedido-demissao') {
    noticeHint.textContent =
      'Indenizado: se você não cumprir o aviso de 30 dias, o valor é descontado (salvo se a empresa dispensar).';
  } else if (reason === 'acordo') {
    noticeHint.textContent =
      'Indenizado: no acordo mútuo (Art. 484-A), o aviso indenizado é pago pela metade (50%).';
  } else {
    noticeHint.textContent =
      'Indenizado: a empresa paga os dias proporcionais (30 + 3/ano) e projeta férias e 13º.';
  }
}

function update() {
  const reason = reasonSelect.value as TerminationReason;
  syncNoticeUI(reason);
  const noticeType = selectedNotice();

  const res = validateTerminationForm({
    salario: salary.value,
    admissao: admission.value,
    demissao: termination.value,
    motivo: reason,
    aviso: noticeType,
    'ferias-vencidas': accruedVac.checked,
    'adiantamento-13': thirteenthAdv.value,
    'saldo-fgts': fgtsBalance.value,
    dependentes: deps.value,
    pensao: alimony.value,
  });

  if (!res.ok) {
    const visible = [...res.errors.keys()].some((id) => touched.has(id));
    showResult('resultado', null, !res.errors.has(salary.id) && visible ? MSG_FIX : undefined);
    renderFgtsRows([]);
    shown = syncErrors(res.errors, touched, shown);
    return;
  }

  const data = res.data;
  const paidOn =
    form.querySelector<HTMLInputElement>('#tax-payment')?.value || data.terminationDate;
  const r = calcTermination({ ...data, paidOn });
  showTaxSources(data.terminationDate.slice(0, 7), paidOn);
  if (r.fallback && !canEstimate({ competence: data.terminationDate.slice(0, 7), paidOn })) {
    showResult('resultado', null, missingTaxRules);
    renderFgtsRows([]);
    shown = syncErrors(new Map(), touched, shown);
    return;
  }
  const year = Number(data.terminationDate.slice(0, 4));

  const rows: ResultRow[] = [
    {
      label: `Saldo de salário (${r.daysWorked}/${r.daysInMonth} dias)`,
      value: formatBRL(r.salaryBalance),
    },
  ];
  if (r.noticePay > 0) {
    rows.push({
      label:
        data.reason === 'acordo'
          ? `Aviso prévio indenizado (50% de ${r.noticeDays}d)`
          : `Aviso prévio indenizado (${r.noticeDays} dias)`,
      value: formatBRL(r.noticePay),
      sub: 'Isento de INSS e IR',
    });
  }
  for (const row of r.thirteenthByYear) {
    rows.push({
      label: `13º proporcional de ${row.year} (${row.months}/12 avos)`,
      value: formatBRL(row.gross),
    });
  }
  if (r.accruedVacation > 0) {
    rows.push({
      label: 'Férias vencidas + 1/3',
      value: formatBRL(r.accruedVacation + r.accruedVacationThird),
      sub: 'Isento de INSS e IR',
    });
  }
  if (r.propVacation > 0) {
    rows.push({
      label: `Férias proporcionais + 1/3 (${r.propVacationMonths}/12)`,
      value: formatBRL(r.propVacation + r.propVacationThird),
      sub: 'Isento de INSS e IR',
    });
  }
  rows.push({ label: 'Total de proventos', value: formatBRL(r.totalEarnings), strong: true });

  if (r.inssSalary > 0) {
    rows.push({ label: 'INSS sobre saldo de salário', value: signedBRL(r.inssSalary, '-') });
  }
  if (r.irrfSalary > 0) {
    rows.push({ label: 'IR sobre saldo de salário', value: signedBRL(r.irrfSalary, '-') });
  }
  for (const row of r.thirteenthByYear) {
    if (row.inss > 0) {
      rows.push({ label: `INSS sobre 13º de ${row.year}`, value: signedBRL(row.inss, '-') });
    }
    if (row.irrf > 0) {
      rows.push({ label: `IR sobre 13º de ${row.year}`, value: signedBRL(row.irrf, '-') });
    }
    if (row.advance > 0) {
      rows.push({
        label: `Adiantamento do 13º de ${row.year}`,
        value: signedBRL(row.advance, '-'),
        tone: 'neg',
      });
    }
  }
  if (r.noticeDeduction > 0) {
    rows.push({
      label: 'Desconto aviso prévio não cumprido',
      value: signedBRL(r.noticeDeduction, '-'),
      sub: '30 dias (Art. 487 §2º CLT)',
      tone: 'neg',
    });
  }
  if (r.alimony > 0) {
    rows.push({
      label: 'Pensão alimentícia',
      value: signedBRL(r.alimony, '-'),
      tone: 'neg',
    });
  }
  rows.push({
    label: 'Líquido da rescisão (TRCT)',
    value: formatBRL(r.netTotal),
    strong: true,
    tone: r.netTotal >= 0 ? 'pos' : 'neg',
  });

  showResult(
    'resultado',
    r.netTotal,
    'Pago pela empresa em até 10 dias corridos (Art. 477 §6º CLT)',
    rows,
  );

  const fgtsRows: ResultRow[] = [
    {
      label: 'FGTS da rescisão (8%)',
      value: formatBRL(r.fgtsMonth),
      sub: 'Depositado na conta vinculada',
    },
  ];
  if (r.fgtsFine > 0) {
    fgtsRows.push({
      label: `Multa do FGTS (${Math.round(r.fgtsFineRate * 100)}%)`,
      value: formatBRL(r.fgtsFine),
      tone: 'pos',
    });
  }
  fgtsRows.push({
    label: 'Saque estimado do FGTS',
    value:
      r.fgtsWithdrawable > 0
        ? formatBRL(r.fgtsWithdrawable)
        : data.reason === 'acordo'
          ? formatBRL(0)
          : 'Sem direito a saque',
    sub:
      data.reason === 'acordo'
        ? '80% do saldo + multa de 20%'
        : data.reason === 'sem-justa-causa'
          ? '100% do saldo + multa de 40%'
          : 'Permanece retido na conta vinculada',
    strong: true,
    tone: r.fgtsWithdrawable > 0 ? 'pos' : undefined,
  });
  fgtsRows.push({
    label: 'Seguro-desemprego',
    value: r.unemploymentInsurance,
    sub:
      data.reason === 'sem-justa-causa'
        ? 'A concessão depende do tempo de trabalho, do histórico de solicitações e dos demais requisitos legais.'
        : undefined,
  });
  renderFgtsRows(fgtsRows);

  updateTableNote(r.tableYear, r.fallback, year);
  shown = syncErrors(new Map(), touched, shown);
}

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', update);
form.addEventListener('change', (e) => {
  const t = e.target as HTMLElement;
  if (t.matches('input[type=date]')) touched.add(t.id);
  update();
});
form.addEventListener('focusout', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('input[type=text], input[type=date]')) {
    if (t.matches('input[type=text]')) formatField(t);
    touched.add(t.id);
    update();
  }
});
form.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.matches('input[type=text]')) {
    formatField(t);
    touched.add(t.id);
    update();
  }
});
restoreForm(form, 'cltplus:form:rescisao:v1');
initFormPersistence(form, 'cltplus:form:rescisao:v1');
update();

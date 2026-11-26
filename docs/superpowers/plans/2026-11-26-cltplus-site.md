# CLT+ Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Site estático com 4 ferramentas CLT (salário líquido, valor das férias, salário no mês das férias, melhor data para férias em BH), tema claro/escuro, sem backend.

**Architecture:** Astro gera páginas estáticas, uma por ferramenta. Toda regra de cálculo vive em módulos TypeScript puros em `src/lib/`, testados com `bun test`; cada página tem um script cliente (TS puro, sem framework de UI) que lê o formulário, chama `src/lib` e escreve o resultado. Cores são variáveis CSS com os mesmos nomes dos tokens do Penpot.

**Tech Stack:** Bun 1.4.5 (mise), Astro (última estável no momento da instalação), TypeScript, `@fontsource-variable/plus-jakarta-sans`. Nenhuma outra dependência.

**Spec:** `docs/superpowers/specs/2026-11-26-cltplus-design.md`. Referência visual: arquivo Penpot, página "Telas" (boards `Mobile · NN`, `Desktop · NN`, `Tablet · 02`, `Estados · Campos e resultado`).

## Global Constraints

- Trabalho num worktree: `WORKTRUNK_WORKTREE_PATH='{{ repo_path }}/.worktrees/{{ branch | sanitize }}' wt switch --create feat/site-v1`; garantir `.worktrees/` no `.gitignore` antes. Commits em Conventional Commits, em inglês, sem trailer de IA.
- Nada digitado sai do navegador: sem analytics, sem fetch, sem fontes/scripts de terceiros.
- Valores monetários: `number` em reais; arredondamento meio-para-cima em centavos com `round2` (Task 1). INSS arredonda no total (não por faixa). IRRF: calcula sem arredondar e arredonda só o imposto final; nunca negativo.
- Tabelas 2026 (Portaria Interministerial MPS/MF nº 13/2026; Lei 15.270/2025):
  - INSS: até 1.621,00 → 7,5%; até 2.902,84 → 9%; até 4.354,27 → 12%; até 8.475,55 (teto) → 14%.
  - IRRF mensal: até 2.428,80 isento; até 2.826,65 7,5% (deduz 182,16); até 3.751,05 15% (394,16); até 4.664,68 22,5% (675,49); acima 27,5% (908,73). Dependente 189,59. Desconto simplificado 607,20.
  - Redução 2026 sobre o imposto: rendimento tributável ≤ 5.000,00 → zera o imposto; 5.000,01 a 7.350,00 → reduz `978,62 − 0,133145 × rendimento` (limitado ao imposto); acima de 7.350,00 → sem redução.
- Feriados: nacionais fixos 01/01, 21/04, 01/05, 07/09, 12/10, 02/11, 15/11, 20/11, 25/12. BH (Lei municipal 11.397/2022): Sexta-feira Santa (Páscoa −2), Corpus Christi (Páscoa +60), 15/08, 08/12. Carnaval (Páscoa −48 e −47) só se a pessoa marcar.
- Datas como string ISO `YYYY-MM-DD`, aritmética só em UTC. Nunca `new Date('YYYY-MM-DD')` com getters locais.
- Moeda exibida com `Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'})`.
- Acessibilidade (spec, seção Acessibilidade): texto ≥ 12 px, foco visível `2px solid var(--color-primary)`, `aria-label="Alternar tema claro/escuro"` no botão de tema, erro em `aria-describedby` do campo, negativos com "−".
- Todo resultado mostra "Valores estimados. Tabelas vigentes: <ano>." e, no fallback, "Tabela de <ano> ainda não publicada; usando a de <ano usado>."
- Textos das telas: copiar do Penpot (inclusive mensagens de erro do board `Estados`).

## Review Focus

1. Entrada de dinheiro em formato brasileiro ("4500", "4.500", "4.500,00", "4500,5", "", "abc"): deve virar número ou `null`, nunca `NaN` exibido. → teste na Task 1.
2. Fuso horário: em `America/Sao_Paulo`, datas não podem pular um dia. → script de teste roda com `TZ=America/Sao_Paulo`; testes na Task 6.
3. Ano sem tabela (férias pagas em 2027): usa 2026 e sinaliza. → teste na Task 2.
4. Limites de faixa: salário acima do teto do INSS; rendimento exatamente 5.000,00, 5.000,01, 7.350,00 e 7.350,01. → testes nas Tasks 2 e 3.
5. Férias que atravessam o ano (dezembro → janeiro): feriados do ano seguinte entram na conta da folga e na linha do tempo. → testes nas Tasks 7 e 8.

---

## File Structure

```
package.json, astro.config.mjs, tsconfig.json, .gitignore
src/lib/money.ts                 round2, formatBRL, parseBRL
src/lib/tables/2026.ts           valores oficiais 2026
src/lib/tables/index.ts          tablesFor(year) com fallback
src/lib/inss.ts                  calcInss
src/lib/irrf.ts                  calcIrrf
src/lib/net-salary.ts            calcNetSalary
src/lib/vacation.ts              calcVacation
src/lib/vacation-month.ts        calcVacationMonth (linha do tempo)
src/lib/calendar/dates.ts        utilidades de data ISO/UTC
src/lib/calendar/holidays.ts     easter, holidaysBH
src/lib/calendar/best-dates.ts   bestVacationPlans
src/styles/global.css            tokens (claro/escuro) + estilos base
src/layouts/Base.astro           <head>, tema, cabeçalho, navegação
src/components/*.astro           Field, ItemList, ToggleRow, ResultCard, Note, ToolLinks, StickyResult
src/pages/index.astro + 4 páginas de ferramenta
src/scripts/*.ts                 lógica cliente de cada página
tests/*.test.ts
```

---

### Task 1: Projeto Astro + utilidades de dinheiro

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `src/pages/index.astro` (placeholder), `src/lib/money.ts`, `tests/money.test.ts`
- Modify: `.gitignore` (adicionar `node_modules/`, `dist/`, `.astro/`, `.worktrees/`)

**Interfaces:**
- Produces: `round2(x: number): number`; `formatBRL(x: number): string`; `parseBRL(s: string): number | null`

- [ ] **Step 1:** `bun add astro` e `bun add -d @types/bun typescript`; scripts em `package.json`: `"dev": "astro dev"`, `"build": "astro build"`, `"test": "TZ=America/Sao_Paulo bun test"`. `astro.config.mjs` com `output: 'static'`. `tsconfig.json` estende `astro/tsconfigs/strict`.
- [ ] **Step 2: Teste que falha** (`tests/money.test.ts`)

```ts
expect(round2(121.575)).toBe(121.58);
expect(round2(385.10475)).toBe(385.10);
expect(round2(-0.004)).toBe(0);
expect(formatBRL(4327.65)).toBe('R$ 4.327,65');
expect(parseBRL('4.500,00')).toBe(4500);
expect(parseBRL('4500')).toBe(4500);
expect(parseBRL('4500,5')).toBe(4500.5);
expect(parseBRL('R$ 1.621')).toBe(1621);
expect(parseBRL('')).toBeNull();
expect(parseBRL('abc')).toBeNull();
expect(parseBRL('-10')).toBeNull();
```

- [ ] **Step 3:** `bun run test` → FAIL (módulo não existe).
- [ ] **Step 4:** Implementar em `src/lib/money.ts`. `round2` arredonda meio-para-cima com correção de ponto flutuante (`Math.round((x + Number.EPSILON) * 100) / 100`, e `-0` vira `0`). `parseBRL`: remove `R$` e espaços; ponto é milhar, vírgula é decimal; rejeita negativos e lixo.
- [ ] **Step 5:** `bun run test` → PASS; `bun run build` → sucesso.
- [ ] **Step 6:** `git commit -m "chore: scaffold astro project with money utils"`

### Task 2: Tabelas 2026 e INSS

**Files:**
- Create: `src/lib/tables/2026.ts`, `src/lib/tables/index.ts`, `src/lib/inss.ts`, `tests/inss.test.ts`

**Interfaces:**
- Produces:
  - `type TaxTables = { year: number; inss: { upTo: number; rate: number }[]; irrf: { upTo: number | null; rate: number; deduction: number }[]; dependentDeduction: number; simplifiedDiscount: number; reduction: { fullUpTo: number; partialUpTo: number; a: number; b: number } }`
  - `tablesFor(year: number): { tables: TaxTables; fallback: boolean }` (ano sem tabela → maior ano disponível ≤ year, ou o menor disponível; `fallback = tables.year !== year`)
  - `calcInss(base: number, t: TaxTables): number`

- [ ] **Step 1: Teste que falha**

```ts
const t = tablesFor(2026).tables;
expect(calcInss(1621, t)).toBe(121.58);
expect(calcInss(4500, t)).toBe(431.51);
expect(calcInss(5300, t)).toBe(543.51);
expect(calcInss(6000, t)).toBe(641.51);
expect(calcInss(8475.55, t)).toBe(988.09);
expect(calcInss(20000, t)).toBe(988.09); // teto
expect(calcInss(0, t)).toBe(0);
expect(tablesFor(2027)).toEqual({ tables: t, fallback: true });
expect(tablesFor(2026).fallback).toBe(false);
```

- [ ] **Step 2:** `bun run test tests/inss.test.ts` → FAIL.
- [ ] **Step 3:** Implementar. INSS progressivo por fatias até o teto; somar sem arredondar e aplicar `round2` só no total (com `round2` da Task 1 o total 121,575 vira 121,58).
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** `git commit -m "feat: add 2026 tax tables and inss calculation"`

### Task 3: IRRF com desconto simplificado e redução 2026

**Files:**
- Create: `src/lib/irrf.ts`, `tests/irrf.test.ts`

**Interfaces:**
- Consumes: `TaxTables`, `round2`
- Produces: `calcIrrf(i: { taxableIncome: number; inss: number; dependents: number; alimony: number }, t: TaxTables): { tax: number; method: 'legal' | 'simplified'; reduction: number }`

Regra: base legal = rendimento − INSS − dependentes×189,59 − pensão; base simplificada = rendimento − 607,20. Usa a base que dá o menor imposto pela tabela (empate → `legal`). Redução calculada sobre `taxableIncome` (rendimento bruto tributável, não a base). Arredonda só `tax` e `reduction` no fim.

- [ ] **Step 1: Teste que falha**

```ts
const t = tablesFor(2026).tables;
const ir = (taxableIncome, inss, dependents = 0, alimony = 0) => calcIrrf({ taxableIncome, inss, dependents, alimony }, t);
expect(ir(4500, 431.51).tax).toBe(0);
expect(ir(5000, 501.51).tax).toBe(0);
expect(ir(5300, 543.51)).toEqual({ tax: 108.84, method: 'simplified', reduction: 272.95 });
expect(ir(6000, 641.51)).toEqual({ tax: 385.10, method: 'legal', reduction: 179.75 });
expect(ir(6000, 641.51, 2).tax).toBe(280.83);
expect(ir(8000, 911.51)).toEqual({ tax: 1040.60, method: 'legal', reduction: 0 });
expect(ir(7350, 821.51).reduction).toBeCloseTo(0, 1);
expect(ir(7350.01, 821.51).reduction).toBe(0);
expect(ir(5000.01, 501.51).tax).toBeGreaterThan(0);
```

- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.
- [ ] **Step 5:** `git commit -m "feat: add irrf calculation with 2026 reduction"`

### Task 4: Salário líquido

**Files:**
- Create: `src/lib/net-salary.ts`, `tests/net-salary.test.ts`

**Interfaces:**
- Consumes: `tablesFor`, `calcInss`, `calcIrrf`, `round2`
- Produces:
  - `type Item = { name: string; mode: 'value' | 'percent'; amount: number; kind?: 'transport' | 'alimony' | 'other' }`
  - `calcNetSalary(i: { baseSalary: number; earnings: Item[]; deductions: Item[]; dependents: number; year: number }): { gross: number; earnings: { name: string; value: number }[]; inss: number; irrf: number; deductions: { name: string; value: number }[]; net: number; tableYear: number; fallback: boolean; errors: Record<string, string> }`

Regras: `%` de ganhos e descontos incide sobre `baseSalary`. Vale-transporte (`kind: 'transport'`) acima de 6% do salário base vira erro em `errors[<índice>]` = "O máximo que a empresa pode descontar é 6%." e entra limitado a 6%. Pensão (`kind: 'alimony'`) entra como `alimony` no IRRF. `gross = baseSalary + Σ earnings`.

- [ ] **Step 1: Teste que falha**

```ts
const r = calcNetSalary({ baseSalary: 4500, dependents: 0, year: 2026,
  earnings: [{ name: 'Comissão', mode: 'value', amount: 800 }],
  deductions: [{ name: 'Vale-transporte', mode: 'percent', amount: 6, kind: 'transport' },
               { name: 'Vale-alimentação', mode: 'value', amount: 50 }] });
expect(r.gross).toBe(5300);
expect(r.inss).toBe(543.51);
expect(r.irrf).toBe(108.84);
expect(r.deductions).toEqual([{ name: 'Vale-transporte', value: 270 }, { name: 'Vale-alimentação', value: 50 }]);
expect(r.net).toBe(4327.65);
const vt = calcNetSalary({ baseSalary: 3000, dependents: 0, year: 2026, earnings: [],
  deductions: [{ name: 'Vale-transporte', mode: 'percent', amount: 8, kind: 'transport' }] });
expect(vt.deductions[0].value).toBe(180);
expect(vt.errors['0']).toBe('O máximo que a empresa pode descontar é 6%.');
expect(calcNetSalary({ baseSalary: 4500, earnings: [], deductions: [], dependents: 0, year: 2027 }).fallback).toBe(true);
```

- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.
- [ ] **Step 5:** `git commit -m "feat: add net salary calculation"`

### Task 5: Valor das férias

**Files:**
- Create: `src/lib/vacation.ts`, `tests/vacation.test.ts`

**Interfaces:**
- Produces: `calcVacation(i: { salary: number; days: number; soldDays: number; averageExtras: number; dependents: number; year: number }): { vacationPay: number; third: number; gross: number; inss: number; irrf: number; net: number; allowance: number; allowanceThird: number; totalNet: number; tableYear: number; fallback: boolean; errors: Partial<Record<'days' | 'soldDays', string>> }`

Regras: diária = (salário + média)/30. `vacationPay = diária × days`, `third = vacationPay/3`; INSS e IRRF (dependentes, sem pensão) sobre `gross = vacationPay + third`, com `taxableIncome = gross`. Abono = diária × soldDays, + 1/3, isento. `totalNet = net + allowance + allowanceThird`. Erros (textos exatos): `days` fora de 5–30 → "As férias precisam ter de 5 a 30 dias."; `soldDays` > 10 → "Você pode vender no máximo 10 dias (1/3 de 30). Ajuste para 10 ou menos."; `days + soldDays` > 30 → `soldDays`: "Férias e dias vendidos somam mais de 30 dias.". Com erro, valores = 0.

- [ ] **Step 1: Teste que falha**

```ts
const v = calcVacation({ salary: 4500, days: 30, soldDays: 0, averageExtras: 0, dependents: 0, year: 2026 });
expect([v.gross, v.inss, v.irrf, v.net]).toEqual([6000, 641.51, 385.10, 4973.39]);
const s = calcVacation({ salary: 4500, days: 20, soldDays: 10, averageExtras: 0, dependents: 0, year: 2026 });
expect([s.gross, s.inss, s.irrf, s.allowance, s.allowanceThird, s.totalNet]).toEqual([4000, 368.60, 0, 1500, 500, 5631.40]);
expect(calcVacation({ salary: 4500, days: 30, soldDays: 12, averageExtras: 0, dependents: 0, year: 2026 }).errors.soldDays)
  .toBe('Você pode vender no máximo 10 dias (1/3 de 30). Ajuste para 10 ou menos.');
expect(calcVacation({ salary: 4500, days: 3, soldDays: 0, averageExtras: 0, dependents: 0, year: 2026 }).errors.days).toBeDefined();
```

- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.
- [ ] **Step 5:** `git commit -m "feat: add vacation pay calculation"`

### Task 6: Datas e feriados de BH

**Files:**
- Create: `src/lib/calendar/dates.ts`, `src/lib/calendar/holidays.ts`, `tests/holidays.test.ts`

**Interfaces:**
- Produces:
  - `addDays(iso: string, n: number): string`; `weekday(iso: string): number` (0 = domingo); `diffDays(a: string, b: string): number` (b − a); `daysInMonth(year: number, month1: number): number`
  - `easter(year: number): string` (algoritmo gregoriano anônimo)
  - `holidaysBH(year: number, o: { carnival: boolean }): Map<string, string>` (ISO → nome, ex.: `'Corpus Christi'`, `'Carnaval'`)

- [ ] **Step 1: Teste que falha**

```ts
expect(easter(2024)).toBe('2024-03-31');
expect(easter(2026)).toBe('2026-04-05');
expect(easter(2027)).toBe('2027-03-28');
const h = holidaysBH(2027, { carnival: true });
expect(h.get('2027-02-08')).toBe('Carnaval');
expect(h.get('2027-02-09')).toBe('Carnaval');
expect(h.get('2027-03-26')).toBe('Sexta-feira Santa');
expect(h.get('2027-05-27')).toBe('Corpus Christi');
expect(h.get('2027-08-15')).toBe('Assunção de Nossa Senhora');
expect(h.get('2027-11-20')).toBe('Consciência Negra');
expect(holidaysBH(2027, { carnival: false }).has('2027-02-08')).toBe(false);
expect(weekday('2027-07-15')).toBe(4);
expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
expect(diffDays('2027-02-01', '2027-03-01')).toBe(28);
```

- [ ] **Step 2:** `bun run test tests/holidays.test.ts` (já com `TZ=America/Sao_Paulo`) → FAIL. **Step 3:** implementar com `Date.UTC`/`getUTC*`. **Step 4:** PASS.
- [ ] **Step 5:** `git commit -m "feat: add bh holiday calendar"`

### Task 7: Melhor data para férias

**Files:**
- Create: `src/lib/calendar/best-dates.ts`, `tests/best-dates.test.ts`

**Interfaces:**
- Consumes: `holidaysBH`, `addDays`, `weekday`, `diffDays`
- Produces:
  - `type Period = { start: string; end: string; days: number; offStart: string; offEnd: string; offDays: number; reason: string }`
  - `type Plan = { periods: Period[]; totalOff: number; gain: number }`
  - `isRestDay(iso: string, o: { workSaturday: boolean; carnival: boolean }): boolean` (domingo, sábado se não trabalha, feriado de BH do ano da própria data)
  - `isValidStart(iso: string, o): boolean`: o dia é útil, e nem o dia seguinte nem o próximo são de descanso (art. 134 §3º)
  - `offSpan(start: string, days: number, o): { offStart: string; offEnd: string; offDays: number }`: estende para trás e para frente enquanto o dia vizinho é de descanso
  - `bestVacationPlans(i: { year: number; totalDays: number; split?: number[]; workSaturday: boolean; carnival: boolean; admissionDate?: string }): Plan[]`

Algoritmo:
1. Divisões. Com `split`, usa só ela. Sem `split`, testa todas com 1 a 3 partes que somam `totalDays`, cada parte ≥ 5 e a maior ≥ 14.
2. Candidatos. Para cada tamanho de parte, os inícios válidos no ano `year`, guardando os 60 com maior `offDays` (empate: data mais cedo).
3. Combinação. Busca em profundidade pela combinação de maior `totalOff`. Os spans de folga não podem se sobrepor nem encostar (pelo menos 1 dia útil entre eles).
4. Data de admissão. Com `admissionDate`, todos os períodos ficam dentro do mesmo período concessivo `[admissão + k anos, admissão + (k+1) anos − 1 dia]`, com k ≥ 1.
5. Retorno. O melhor plano de cada número de períodos que tiver solução, ordenado por `totalOff` decrescente (empate: menos períodos). Os períodos de cada plano vêm em ordem de data.
6. Ganho e motivo. `gain = totalOff − Σ(days + dias de descanso semanais)`, onde os dias de descanso semanais são 2, ou 1 se trabalha aos sábados. `reason` é o nome do primeiro feriado dentro do span de folga ("emenda com <nome>"), ou "" se não houver.

- [ ] **Step 1: Teste que falha**

```ts
const o = { workSaturday: false, carnival: true };
expect(isValidStart('2027-07-14', o)).toBe(true);   // quarta
expect(isValidStart('2027-07-15', o)).toBe(false);  // quinta
expect(isValidStart('2027-07-15', { ...o, workSaturday: true })).toBe(true);
expect(isValidStart('2027-07-16', { ...o, workSaturday: true })).toBe(false);
expect(offSpan('2027-02-01', 7, o)).toEqual({ offStart: '2027-01-30', offEnd: '2027-02-09', offDays: 11 });
expect(offSpan('2027-12-20', 12, o).offEnd).toBe('2028-01-02'); // atravessa o ano com 01/01/2028
const plans = bestVacationPlans({ year: 2027, totalDays: 30, workSaturday: false, carnival: true });
expect(plans[0].totalOff).toBeGreaterThanOrEqual(39);
for (const p of plans) {
  expect(p.periods.reduce((s, x) => s + x.days, 0)).toBe(30);
  expect(Math.max(...p.periods.map(x => x.days))).toBeGreaterThanOrEqual(14);
  p.periods.forEach(x => expect(isValidStart(x.start, o)).toBe(true));
  p.periods.slice(1).forEach((x, k) => expect(diffDays(p.periods[k].offEnd, x.offStart)).toBeGreaterThan(1));
}
const fixed = bestVacationPlans({ year: 2027, totalDays: 30, split: [15, 10, 5], workSaturday: false, carnival: true });
expect(fixed.length).toBe(1);
expect(fixed[0].periods.map(x => x.days).sort((a, b) => a - b)).toEqual([5, 10, 15]);
const adm = bestVacationPlans({ year: 2027, totalDays: 30, workSaturday: false, carnival: true, admissionDate: '2026-06-01' });
adm.forEach(p => p.periods.forEach(x => { expect(x.start >= '2027-06-01').toBe(true); expect(x.end <= '2028-05-31').toBe(true); }));
```

- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS, e a suíte completa em menos de 2 s (`bun run test`).
- [ ] **Step 5:** `git commit -m "feat: add best vacation dates planner"`

### Task 8: Linha do tempo do mês das férias

**Files:**
- Create: `src/lib/vacation-month.ts`, `tests/vacation-month.test.ts`

**Interfaces:**
- Consumes: `calcVacation`, `calcInss`, `tablesFor`, datas da Task 6
- Produces: `calcVacationMonth(i: { salary: number; start: string; days: number; soldDays: number; dependents: number; payday: number; advance?: { amount: number; day: number } }): { events: { date: string; title: string; amount: number; detail: string }[] }`

Regras:
- **Pagamento das férias:** em `start − 2 dias`, recuando para o dia útil anterior se cair em descanso (seg–sex, feriados de BH sem Carnaval). Valor = `calcVacation(...).totalNet`, com `year` = ano da data de pagamento.
- **Meses afetados:** para cada mês tocado pelas férias, `dias trabalhados = 30 − dias de férias no mês` (mês comercial). Saldo = salário/30 × dias trabalhados, menos o INSS do saldo e o adiantamento daquele mês.
  - shortcut: INSS só sobre o saldo, sem juntar com as férias da competência. Trocar pela regra da competência quando houver validação com um holerite real.
  - O saldo é pago no `payday`-ésimo dia útil do mês seguinte (dia útil = segunda a sábado, exceto feriados de BH sem Carnaval; o sábado conta, como na regra do 5º dia útil).
- **Adiantamento:** se houver, aparece como evento no dia `advance.day` de cada mês afetado em que esse dia não estiver dentro das férias.
- **Ordem:** eventos ordenados por data.
- **Títulos:** "Pagamento das férias", "Salário de <mês por extenso>", "Adiantamento de <mês>".
- **Arredondamento:** todo `amount` passa por `round2`.

- [ ] **Step 1: Teste que falha**

```ts
const r = calcVacationMonth({ salary: 4500, start: '2027-07-13', days: 30, soldDays: 0, dependents: 0, payday: 5 });
expect(r.events.map(e => [e.date, e.title, e.amount])).toEqual([
  ['2027-07-09', 'Pagamento das férias', 4973.39],
  ['2027-08-06', 'Salário de julho', round2(1650 - calcInss(1650, tablesFor(2027).tables))],
  ['2027-09-06', 'Salário de agosto', round2(2850 - calcInss(2850, tablesFor(2027).tables))],
]);
const dec = calcVacationMonth({ salary: 4500, start: '2027-12-20', days: 20, soldDays: 0, dependents: 0, payday: 5 });
expect(dec.events.map(e => e.title)).toEqual(['Pagamento das férias', 'Salário de dezembro', 'Salário de janeiro']);
```

(09/07/2027 é sexta; 06/08 é o 5º dia útil de agosto; 06/09 é o 5º dia útil de setembro, porque o sábado 04/09 conta.)

- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.
- [ ] **Step 5:** `git commit -m "feat: add vacation month payment timeline"`

### Task 9: Tema, layout base e página inicial

**Files:**
- Create: `src/styles/global.css`, `src/layouts/Base.astro`, `src/components/ToolLinks.astro`, `src/components/Icon.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Produces:
  - `Base.astro` props: `{ title: string; description: string; current?: 'salario-liquido' | 'ferias' | 'salario-mes-ferias' | 'melhor-data-ferias' }`
  - `Icon.astro` props: `{ name: 'wallet' | 'sun' | 'calendarClock' | 'calendarCheck' | 'lock' | 'bulb' | 'plus' | 'chevronRight' | 'chevronDown' | 'arrowLeft' | 'moon' | 'alert'; size?: number }`. Paths Lucide iguais aos do Penpot, com `aria-hidden="true"`.
  - Classes CSS usadas pelas páginas: `.card`, `.field`, `.field--error`, `.input`, `.segmented`, `.switch-row`, `.result-row`, `.note--warn|info|pos`, `.btn`, `.btn--soft`, `.chip`, `.sticky-result`.

Passos:
- [ ] **Step 1: Tokens.** `global.css` define `--color-bg`, `--color-bg-subtle`, `--color-surface`, `--color-text`, `--color-muted`, `--color-border`, `--color-border-strong`, `--color-track`, `--color-primary`, `--color-primary-soft`, `--color-primary-strong`, `--color-on-primary`, `--color-positive`, `--color-positive-soft`, `--color-negative`, `--color-warn-soft`, `--color-warn-text`, `--color-holiday`, `--color-weekend` e `--color-knob`.
  - Os valores saem dos conjuntos `Cores/Claro` e `Cores/Escuro` do Penpot.
  - O tema claro fica em `:root`. O escuro aplica em `:root[data-theme="dark"]` e também em `@media (prefers-color-scheme: dark)` com `:root:not([data-theme="light"])`.
  - Também em `global.css`: fonte Plus Jakarta Sans via `@fontsource-variable`, foco `:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px }`, `::selection` com `--color-primary-soft` e numerais tabulares nos valores.
- [ ] **Step 2: Layout base.** `Base.astro` traz:
  - um script inline no `<head>` que lê `localStorage['theme']` dentro de try/catch e define `data-theme` antes de pintar;
  - o cabeçalho com logo, navegação (desktop ≥ 1024 px) e o botão de tema com `aria-label`;
  - `<main>` com largura máxima de 1120 px.
- [ ] **Step 3: Página inicial.** `index.astro` segue o Penpot `Mobile/Desktop · 01`: título, 4 cards-link (grade 2×2 a partir de 1024 px), aviso de privacidade e "Em breve: 13º salário, rescisão e hora extra.".
- [ ] **Step 4: Verificar.** `bun run build` sem erros. `bun run dev` e abrir `/` em 390 px e em 1440 px, nos dois temas. O botão de tema alterna e a escolha se mantém ao recarregar. Comparar com os boards do Penpot.
- [ ] **Step 5:** `git commit -m "feat: add theme tokens, base layout and home page"`

### Task 10: Página Salário líquido

**Files:**
- Create: `src/pages/salario-liquido.astro`, `src/scripts/net-salary.ts`, `src/scripts/form.ts`, `src/components/Field.astro`, `src/components/ItemList.astro`, `src/components/ResultCard.astro`, `src/components/StickyResult.astro`, `src/components/Note.astro`

**Interfaces:**
- Consumes: `calcNetSalary`, `parseBRL`, `formatBRL`, `Base.astro`
- Produces:
  - `Field.astro` props: `{ id: string; label: string; prefix?: string; hint?: string; inputmode?: 'decimal' | 'numeric'; value?: string }`. Renderiza `<label for>`, o input e `<p id="<id>-msg">` ligado por `aria-describedby`.
  - `ItemList.astro` props: `{ id: string; title: string; hint: string; addLabel: string; suggestions: string[]; initial: { name: string; mode: 'value' | 'percent'; amount: string; kind?: string }[] }`. Cada item tem o seletor R$/% (`role="radiogroup"`), o valor e o botão "Remover" com `aria-label="Remover <nome>"`. As sugestões adicionam um item.
  - `StickyResult.astro` props: `{ label: string; targetId: string }`. É uma barra `position: fixed` no rodapé, visível só abaixo de 1024 px e escondida (via `IntersectionObserver`) enquanto o card `#<targetId>` está na tela. "Ver detalhes" rola até o card.
  - `setFieldError(id: string, msg: string | null): void` em `src/scripts/form.ts`, reutilizado pelas Tasks 11–13.

Passos:
- [ ] **Step 1: Página.** Montar a página conforme `Mobile/Desktop · 02`, com os valores iniciais do Penpot: salário 4.500,00, Comissão 800,00, VT 6%, VA 50,00, Plano de saúde 0,00, dependentes 0.
- [ ] **Step 2: Script cliente.** Recalcula a cada `input`. Com o salário vazio ou inválido, mostra o estado vazio ("R$ —" e "Digite seu salário base para ver quanto sobra depois dos descontos."). As mensagens de erro aparecem no `blur`, com os textos do board `Estados`.
- [ ] **Step 3: Verificar.**
  - No navegador, com os valores iniciais, o líquido é R$ 4.327,65.
  - VT em 8% mostra o erro.
  - O salário vazio mostra o estado vazio.
  - A barra fixa aparece em 390 px e some ao chegar no card.
  - Funciona com teclado (Tab passa por todos os controles com foco visível).
  - Testar nos dois temas.
- [ ] **Step 4:** `git commit -m "feat: add net salary page"`

### Task 11: Página Valor das férias

**Files:**
- Create: `src/pages/ferias.astro`, `src/scripts/vacation.ts`

**Interfaces:**
- Consumes: `calcVacation`, `Field`, `ResultCard`, `StickyResult`, `Note`, `setFieldError`

- [ ] **Step 1:** Página conforme `Mobile/Desktop · 03`, com o botão "Ver como fica meu salário no mês" levando a `/salario-mes-ferias?salario=<v>&dias=<d>&vendidos=<n>`.
- [ ] **Step 2: Verificar.**
  - 4.500 com 30 dias mostra R$ 4.973,39.
  - 20 dias com 10 vendidos mostra o abono isento e o total R$ 5.631,40.
  - 12 vendidos mostra o erro exato.
  - A barra fixa e os dois temas funcionam.
- [ ] **Step 3:** `git commit -m "feat: add vacation pay page"`

### Task 12: Página Salário no mês das férias

**Files:**
- Create: `src/pages/salario-mes-ferias.astro`, `src/scripts/vacation-month.ts`

**Interfaces:**
- Consumes: `calcVacationMonth`, `Field`, `Note`, `setFieldError`, `isValidStart` (para o erro do início)

- [ ] **Step 1:** Página conforme `Mobile/Desktop · 04`, com o campo de data como `<input type="date">`. Lê os parâmetros da URL vindos da Task 11. O dia de pagamento é um campo numérico (padrão 5, rótulo "º dia útil do mês seguinte"). O adiantamento é um switch que revela os campos de valor e dia. Linha do tempo em `<ol>`, com o card "Por que o salário depois das férias vem menor?".
- [ ] **Step 2: Verificar.** Início 13/07/2027 com 30 dias mostra 09/07, 06/08 e 06/09. Início numa quinta mostra o erro "As férias não podem começar numa quinta: …" do board `Estados`.
- [ ] **Step 3:** `git commit -m "feat: add vacation month page"`

### Task 13: Página Melhor data para férias

**Files:**
- Create: `src/pages/melhor-data-ferias.astro`, `src/scripts/best-dates.ts`, `src/components/MiniCalendar.astro`

**Interfaces:**
- Consumes: `bestVacationPlans`, `holidaysBH`, `isRestDay`

Passos:
- [ ] **Step 1: Página.** Segue `Mobile/Desktop · 05`:
  - **Ano:** segmentado com o ano atual e o seguinte.
  - **Dias de férias:** campo de número.
  - **Divisão:** "O site sugere" ou "Eu escolho". "Eu escolho" mostra até 3 campos de dias.
  - **Switches:** Carnaval e sábado.
  - **Admissão:** data, opcional.
  - **Resultados:**
    - o card "Melhor opção" com os períodos e um mini calendário do 1º período;
    - as demais opções em cards menores;
    - o ganho no formato "+N dias de folga".
- [ ] **Step 2: Mini calendário.** Cada dia é um `<li>` com `aria-label` (ex.: "8 de fevereiro, Carnaval, folga"), com legenda visível.
- [ ] **Step 3: Desempenho.** Recalcular com debounce de 250 ms. Se o cálculo passar de 200 ms (medir com `performance.now()`), registrar no console em dev. Não usar web worker.
- [ ] **Step 4: Verificar.** O padrão (2027, 30 dias, Carnaval ligado) mostra ≥ 39 dias de folga na melhor opção. "Eu escolho" com 15 + 10 + 5 mostra só essa divisão. Checar os dois temas e os 390 px.
- [ ] **Step 5:** `git commit -m "feat: add best vacation dates page"`

### Task 14: Verificação final

- [ ] **Step 1:** `bun run test` → todos passam; `bun run build` → sem avisos.
- [ ] **Step 2:** Abrir o build (`bunx astro preview`) e conferir as 5 páginas.
  - Larguras: 390, 834 e 1440 px.
  - Temas: claro e escuro.
  - Rolagem: nenhuma página rola na horizontal.
  - Teclado: navegação só por teclado, com foco visível.
  - Requisições: nenhuma para fora do site (aba Rede).
- [ ] **Step 3:** Rodar `/impeccable audit` no site e corrigir P0/P1.
- [ ] **Step 4:** `git commit` das correções; abrir PR `feat: add clt+ site v1`.

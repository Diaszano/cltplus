# Calculation rules

[Versão em português](../pt-br/calculos.md) · [Index](../README.md)

This document explains how each calculator reaches its result. The source of truth is the code in `src/lib/`; the tests in `tests/` have worked examples.

> [!NOTE]
> The values are **educational estimates**. Collective agreements, company rules and specific situations can change the result.

## Glossary

| Term | Meaning                                                                      |
| ---- | ---------------------------------------------------------------------------- |
| CLT  | Brazil's labor code for formal employment                                    |
| INSS | Social security contribution withheld from pay                               |
| IRRF | Income tax withheld at source                                                |
| FGTS | Severance fund: the employer deposits 8% of pay into the worker's account    |
| DSR  | Paid weekly rest (usually Sunday)                                            |
| 13º  | 13th salary, a mandatory yearly bonus of one month's pay                     |
| PJ   | Working as a contractor through one's own company                            |
| PAT  | Workers' Food Program, which governs meal-voucher deductions                 |
| TST  | Superior Labor Court; its _Súmulas_ and _OJs_ are binding case-law summaries |

## General conventions

- **Rounding:** every money amount is rounded to cents with `round2`.
- **Hour divisor:** depends on the schedule. `5x2` uses `5 × hours per day × 5` (8h/day → 200h), `6x1` uses `6 × hours per day × 5`, `12x36` uses 210h and a custom schedule uses the divisor entered. Without a schedule, the default is 220h.
- **Night hour:** lasts 52m30s. One clock hour equals `60 / 52.5` night hours, with a 20% premium.
- **Tax period:** INSS uses the competence month's table; IRRF uses the payment date's table (see [Architecture](architecture.md#tables-by-effective-period)).

## 2026 tables

Sources: Portaria Interministerial MPS/MF nº 13/2026 (INSS) and Law 15,270/2025 (IRRF). Amounts are in Brazilian reais (R$).

**INSS (progressive by bracket):**

| Salary bracket       | Rate |
| -------------------- | ---- |
| up to 1,621.00       | 7.5% |
| 1,621.01 to 2,902.84 | 9%   |
| 2,902.85 to 4,354.27 | 12%  |
| 4,354.28 to 8,475.55 | 14%  |

Above 8,475.55 (the ceiling), the contribution stops growing.

**IRRF (monthly):**

| Taxable base         | Rate  | Deduction |
| -------------------- | ----- | --------- |
| up to 2,428.80       | —     | —         |
| 2,428.81 to 2,826.65 | 7.5%  | 182.16    |
| 2,826.66 to 3,751.05 | 15%   | 394.16    |
| 3,751.06 to 4,664.68 | 22.5% | 675.49    |
| above 4,664.68       | 27.5% | 908.73    |

- Deduction per dependent: 189.59.
- Simplified discount: 607.20.
- **Law 15,270/2025 reduction:** with taxable income up to 5,000, tax is reduced by up to 312.89 (in practice, down to zero). Between 5,000.01 and 7,350, the reduction is `978.62 − 0.133145 × income`, capped at the calculated tax.

## INSS

The salary is split into the brackets and each part pays its own rate. The sum is rounded cumulatively, so the brackets shown under "Como foi calculado?" (how it was calculated) add up exactly to the amount withheld.

## IRRF

The engine computes both bases and uses the one with **less tax**:

- **Legal deductions:** taxable income − INSS − dependents × 189.59 − alimony.
- **Simplified discount:** taxable income − 607.20.

It then applies the table and, last, the Law 15,270/2025 reduction.

## Net salary

`src/lib/net-salary.ts`

1. **Extra earnings** can be entered as an amount, a % of the base salary or hours:
   - Overtime: `salary / divisor × (1 + 50% or 100%) × hours`.
   - Night premium: `salary / divisor × 20% × hours × 60/52.5`.
   - Bonus (_prêmio_): subject to IRRF but not INSS.
   - Exempt item (e.g. an indemnity allowance): no INSS or IRRF, but added to net pay.
2. **Deductions:**
   - Transit pass as a %: applied to the **base salary** and capped at 6% (Law 7,418/1985).
   - Meal voucher under PAT: a % of the benefit's cost, capped at 20%.
   - Absences: reduce the INSS and IRRF base.
   - Alimony: counts as a legal IRRF deduction.
   - Any other % deduction applies to gross pay.
3. **Net pay** = gross + exempt items − INSS − IRRF − deductions.

## 13th salary

`src/lib/thirteenth.ts`

- Base = salary + average variable pay. Gross = `base × months worked / 12`.
- **1st installment:** 50% of gross, with no deductions (Law 4,749/1965).
- **2nd installment:** gross − 1st installment − INSS − IRRF − alimony.
- INSS and IRRF apply to the whole 13th salary, taxed exclusively at source (separately from the month's salary).

## Vacation pay

`src/lib/vacation.ts`

- Daily rate = (salary + average variable pay) / 30.
- Vacation = daily rate × days (5 to 30), plus the constitutional 1/3 bonus.
- INSS and IRRF apply to vacation + 1/3.
- **Sold days** (_abono pecuniário_, up to 10 days, with vacation + sold days ≤ 30): exempt from INSS and IRRF. The 1/3 on sold days is INSS-exempt but counts toward the IRRF base (Solução de Consulta Cosit nº 209/2021).
- **13th salary advance** (optional): half of (salary + average), with no deductions.

## Salary in the vacation month

`src/lib/vacation-month.ts`

Builds a timeline of what lands in the account:

1. **Vacation receipt:** paid at least 2 days before the start (CLT art. 145). If that date falls on a weekend or holiday, it moves back to the previous business day.
2. **Salary advance**, if the company pays one.
3. **Salary for days worked** in each month the vacation touches, paid on the chosen day: the n-th business day (Sundays and holidays don't count) or a fixed day of the month.

The INSS already withheld on the vacation receipt is split across the competence months, never above the INSS due each month.

## Overtime

`src/lib/overtime.ts`

- Hourly rate = salary / divisor.
- 50%: `hourly × 1.5`. 100%: `hourly × 2`.
- Night overtime: `hourly × 1.2 × 1.5 × hours × 60/52.5`. The night premium is part of the night overtime base (TST SDI-1 OJ 97).
- **DSR reflection** (optional): `total overtime / business days × Sundays and holidays` (defaults: 25 and 5), per Law 605/1949 and TST Súmula 172.
- The INSS and IRRF impact is **marginal**: the difference between the tax on the salary with and without overtime.
- FGTS (8%) is shown for information; it does not come out of pay.

## Hourly rate

`src/lib/hourly-rate.ts`

From salary and schedule: gross hourly rate, net hourly rate (monthly net / divisor), daily rate, per-minute rate, 50% and 100% overtime rates and night hour rate. It also shows what N hours are worth.

## Termination

`src/lib/termination.ts`

**Notice period** (Law 12,506/2011): 30 days + 3 per full year, up to 90 days.

| Reason                        | Paid-out notice                        | Proportional 13th | Proportional vacation | FGTS fine | FGTS withdrawal | Unemployment insurance |
| ----------------------------- | -------------------------------------- | ----------------- | --------------------- | --------- | --------------- | ---------------------- |
| Dismissal without cause       | Employer pays the notice               | Yes               | Yes                   | 40%       | 100%            | May qualify            |
| Mutual agreement (art. 484-A) | Employer pays half                     | Yes               | Yes                   | 20%       | 80%             | No                     |
| Resignation                   | 1 salary deducted if notice not worked | Yes               | Yes (TST Súmula 261)  | —         | —               | No                     |
| Dismissal for cause           | —                                      | No                | No                    | —         | —               | No                     |

Other rules:

- Paid-out notice **projects** the end date, and the projection counts toward 13th salary and vacation months.
- **13th salary:** 1/12 per month with at least 15 days under contract. Any advance already received is deducted.
- **Overdue vacation** + 1/3: due for every reason, including dismissal for cause (art. 146).
- **Proportional vacation** + 1/3: counted from the start of the current accrual period.
- **Taxes:** INSS and IRRF apply separately to the salary balance and to the 13th salary. Paid-out notice and indemnified vacation are exempt.
- **FGTS:** 8% of salary balance + 13th + notice, added to the balance entered. The fine applies to that total.

## Compare offers

**CLT × CLT** (`src/lib/offers.ts`): calculates each offer's monthly net pay (with the deductions entered) and compares net pay, benefits and net + benefits.

**CLT × PJ** (`src/lib/clt-pj.ts`), as yearly amounts using that year's December tables:

- **CLT:** 11 months of net pay + 30 days of vacation (net) + 13th salary (net) − deductions × 12, plus benefits × months. FGTS (12 × 8% of salary + 8% of gross vacation) can be included or left out.
- **PJ:** invoice × months − tax (rate entered) − costs × 12 − charges × 12, plus benefits × 12.
- **Equivalence:** finds, to the cent, the smallest PJ invoice (or CLT salary) that matches the other offer's yearly total.
- **Unknown PJ tax:** the “Não sei o imposto” (I don't know the tax) button estimates the effective Simples Nacional rate for services (`src/lib/simples.ts`): `(revenue × bracket rate − deduction) ÷ revenue`, using the Annex III and V tables of LC 123/2006 (art. 18 §1-A). Yearly revenue is the invoice × billed months. Annex III applies when payroll (with charges and pró-labore) is 28% or more of revenue (§§ 5-J and 24); below that, Annex V applies (§ 5-M). The estimate goes up to R$ 3.6 million a year and does not cover MEI.

## Best vacation dates

`src/lib/calendar/best-dates.ts`

- **Rest days:** Sunday, Saturday (if the person doesn't work Saturdays) and holidays.
- **Valid start** (art. 134 §3): must be a business day and cannot fall in the 2 days before a holiday or a Sunday.
- **Split** (art. 134 §1): 1 to 3 periods, each at least 5 days. From 24 days up, one period must have at least 14; below 24 days that requirement does not apply and up to 2 periods fit.
- **Your own split:** starts with a single period holding all the days. A 2nd period can be added from 10 days (5 + 5) and a 3rd from 24 (14 + 5 + 5). Each new period starts with 5 days and the first keeps the rest; changing the total of days rebuilds the split.
- **Notice** (art. 135): the first suggested date is at least 30 days from today.
- **Concession period** (optional): with the hire date, it only suggests dates the employer can grant.
- **Ranking:** first by the longest total of consecutive days off, then by the gain over the vacation days used.
- **Export:** chosen periods can be downloaded as `.ics` (`calendar/ics.ts`).

**Holidays** (`calendar/holidays.ts`): national, plus local ones for Belo Horizonte, São Paulo, Rio de Janeiro, Brasília, Curitiba, Porto Alegre, Salvador, Recife, Fortaleza and Florianópolis. Carnival and Corpus Christi are optional where they are not official holidays.

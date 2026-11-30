# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Brazilian workers under the CLT regime (and people negotiating an offer or leaving a job) who need to check or simulate how much they will receive or pay in formal employment events — monthly salary, 13th salary, vacation, the best vacation window around holidays, overtime and termination — right on their phone or computer, with no spreadsheets or sign-ups.

## Product Purpose

Turn CLT rules and the current progressive tables (2026 INSS and IRRF) into instant, readable and transparent calculators, where every deduction and earning is itemized line by line.

## Positioning

Unlike calculation portals full of ads, pop-ups and email capture, CLT+ runs 100% of the calculations locally in the user's browser, with no server, no sign-up and no financial data sent anywhere.

## Operating Context

Quick, one-off use in the browser (desktop or phone), often with the payslip, a salary offer or the HR calendar open alongside. It must work offline-friendly after loading, accept Brazilian number input (`R$ 4.500,00`, comma as the decimal separator) and show results immediately in real time.

## Capabilities and Constraints

- 9 static tools built with Astro + client-side TypeScript:
  1. Net salary (`salario-liquido`)
  2. 13th salary (`decimo-terceiro`)
  3. Vacation pay (`ferias`)
  4. Salary in the vacation month (`salario-mes-ferias`)
  5. Best vacation dates (`melhor-data-ferias`) — with city selection (municipal/state holidays + a "national only" option, keeping Belo Horizonte supported)
  6. Overtime (`hora-extra`)
  7. Hourly rate (`valor-hora`)
  8. Termination (`rescisao`)
  9. Compare CLT offers (`comparar-propostas`)
- Calculation basis: 2026 tables (`src/lib/tables/2026.ts`), default divisor of 220 hours/month.
- All calculation logic (`src/lib/*`) and factual copy must be preserved in full.
- Static deploy with `base: '/cltplus'`.

## Brand Commitments

- **Name**: `CLT+` (keep as is).
- **Theme**: official **Catppuccin** palette with all 4 flavors (`Latte`, `Frappé`, `Macchiato`, `Mocha`), with **Latte** as the light default and **Macchiato** as the dark default.
- **Primary color**: **Blue** (Catppuccin `Blue`) as the brand's primary color.
- **Privacy**: an explicit, truthful statement that everything is calculated on the user's device and nothing is sent anywhere.

## Evidence on Hand

- Tool pages in `src/pages/*.astro` and unit tests in `tests/`.
- Tax tables and rules implemented in `src/lib/`.
- Visual prototype connected in Penpot (`CLT+ · UI & Design System`).

## Product Principles

1. **Payslip clarity**: aligned tabular numbers, an honest breakdown of every item and immediate emphasis on the net amount or the real gain in days off.
2. **Verifiable privacy**: zero sign-up, zero tracking, zero salary data sent to servers.
3. **Real-world speed**: results update while the user types, with no required "Calculate" button and no friction on mobile.
4. **Labor-law rigor without legalese**: explain rules (art. 134, 135, 457, the 220-hour divisor) in plain language right next to the field where they matter.

## Accessibility & Inclusion

- WCAG AA compliance (contrast >= 4.5:1 for normal text, >= 3:1 for large text).
- Full keyboard navigation (including a skip link), `aria-live="polite"` for dynamic results, `prefers-reduced-motion` respected and touch targets >= 44×44px on mobile.

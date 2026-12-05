# Architecture

[Versão em português](../pt-br/arquitetura.md) · [Index](../README.md)

CLT+ is a static site built with [Astro](https://astro.build/). There is no server or database: the HTML is generated at build time and every calculation runs in the visitor's browser.

## Layers

```mermaid
flowchart LR
  Pages["Astro pages<br/>src/pages"] --> Components["Components<br/>src/components"]
  Pages --> Scripts["Client scripts<br/>src/scripts"]
  Scripts --> Lib["Calculation engine<br/>src/lib"]
  Scripts --> Storage["localStorage /<br/>sessionStorage"]
  Lib --> Tables["Tables by effective period<br/>src/lib/tables"]
  Lib --> Calendar["Calendar and holidays<br/>src/lib/calendar"]
```

| Layer             | Responsibility                                                                                                         | May depend on       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `src/pages/`      | One page per tool. Builds the form and the statement out of components.                                                | components, scripts |
| `src/components/` | Reusable UI pieces (`Field`, `ItemList`, `ResultCard`, `MiniCalendar`…).                                               | other components    |
| `src/scripts/`    | Reads the form, validates it, calls the calculation engine and updates the page. Also saves simulations on the device. | `src/lib`, DOM      |
| `src/lib/`        | Labor and tax rules in plain TypeScript.                                                                               | only `src/lib`      |

The main rule: **`src/lib` knows nothing about the DOM or Astro.** That keeps calculations testable with `bun test` and reusable across tools. For example, the CLT × PJ comparison reuses the net salary, vacation and 13th salary calculations.

## Tool map

| Route                 | Client script                               | Calculation module                          |
| --------------------- | ------------------------------------------- | ------------------------------------------- |
| `/salario-liquido`    | `net-salary.ts`                             | `net-salary.ts`                             |
| `/decimo-terceiro`    | `thirteenth.ts`                             | `thirteenth.ts`                             |
| `/ferias`             | `vacation.ts`                               | `vacation.ts`                               |
| `/salario-mes-ferias` | `vacation-month.ts`                         | `vacation-month.ts`                         |
| `/melhor-data-ferias` | `best-dates.ts`                             | `calendar/best-dates.ts`, `calendar/ics.ts` |
| `/hora-extra`         | `overtime.ts`                               | `overtime.ts`                               |
| `/valor-hora`         | `hourly-rate.ts`                            | `hourly-rate.ts`, `schedule.ts`             |
| `/rescisao`           | `termination.ts`                            | `termination.ts`                            |
| `/comparar-propostas` | `offers.ts`, `clt-pj.ts`, `compare-view.ts` | `offers.ts`, `clt-pj.ts`                    |
| `/guia`               | —                                           | `payroll-guide.ts`                          |

The tool registry (name, route, icon and home page group) lives in `src/lib/tools.ts`.

Shared pieces:

- `src/lib/inss.ts` and `src/lib/irrf.ts`: taxes used by every calculator.
- `src/lib/money.ts`: rounding to cents (`round2`) and formatting/parsing of Brazilian real amounts.
- `src/lib/validation.ts`: form validation, with messages in Portuguese.
- `src/scripts/form.ts`: form utilities (per-field errors, dynamic lists, result cards).

## Tables by effective period

The official tables live in `src/lib/tables/generated.json`. Each rule has `from`, an optional `through` and `source`, the link to the official source.

- **INSS** is picked by the **competence** month (the month worked).
- **IRRF** is picked by the **payment date**, because income tax follows the cash basis.

That is why the calculators ask for "Competência" and "Data de pagamento" (the `TaxPeriodFields` component). When no rule covers the period, the engine falls back to the latest table in `src/lib/tables/2026.ts` and the page shows the estimated-table notice (`TableNote`). This estimate is only offered for periods after the newest official rule (`canEstimate` in `src/lib/tables/index.ts`): the result is shown with an "estimated with the YYYY tables" note. A period before the first official rule is never estimated with newer tables, and the calculator shows no result.

The workflow described in [Deployment and operations](deployment.md#automatic-table-updates) keeps `generated.json` up to date.

## Privacy and on-device data

Nothing is sent to a server. Forms can be saved in the browser itself (`src/scripts/persist.ts`):

| Key / mechanism               | What it stores                                                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| per-tool `localStorage`       | The filled-in fields of each calculator, to pick up where you left off.                                               |
| `cltplus:profile:v1`          | A profile shared across calculators: salary, dependents, schedule, hire date, city, etc.                              |
| `cltplus:temporary` (session) | Turns on “Simular sem salvar” (simulate without saving). While on, nothing is read from or written to `localStorage`. |

The `/configuracoes` (settings) page holds the color palette and privacy controls (`PrivacySettings`): the “Simular sem salvar” (simulate without saving) switch and the “Apagar meus dados deste aparelho” (delete my data from this device) button, which removes everything that was saved. While the simulation is temporary, a header notice on every page links to that page. The chosen palette is kept in `localStorage` (`theme`) and applies to the whole site.

Every page carries a **Content-Security-Policy** in a `<meta>` tag generated by Astro (`security.csp` in `astro.config.mjs`). It only allows the site\'s own scripts and styles whose hash matches the build, so no third-party script can run or send data elsewhere. The two inline theme scripts in `src/layouts/Base.astro` get their hash from their own text: if you edit one, the hash follows automatically.

## Tests

Tests live in `tests/`, one file per module. They cover the calculation engine, validation, calendar, persistence and maintenance scripts. Run them with `bun run test`, which pins the time zone to `America/Sao_Paulo`: several rules depend on the local date.

Browser tests live in `tests/e2e/` and run with `bun run test:e2e`, using the Playwright library inside `bun test` (no Node). They build the site, serve `dist/` under `/cltplus` and check that every page opens without JavaScript errors, shows a calculated result and recalculates when the salary changes. The first time, install the browser with `bunx playwright install chromium`.

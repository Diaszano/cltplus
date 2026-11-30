<div align="center">
  <img src="public/favicon.svg" alt="CLT+ logo" width="72" />
  <h1>CLT+</h1>
  <p>
    Free calculators for Brazilian CLT employment that run 100% in the browser: net salary, 13th salary, vacation pay, overtime, termination and more, using the official 2026 INSS and IRRF tables.
  </p>
  <p>
    <a href="https://diaszano.github.io/cltplus"><strong>Open the site</strong></a> ·
    <a href="#available-tools">Tools</a> ·
    <a href="#run-locally">Run locally</a> ·
    <a href="#docker">Docker</a> ·
    <a href="#documentation">Documentation</a> ·
    <a href="#contributing">Contributing</a>
  </p>
  <p>
    <a href="README.md">Português</a> · <strong>English</strong>
  </p>
  <p>
    <a href="https://github.com/Diaszano/cltplus/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/Diaszano/cltplus/ci.yml?style=flat-square&label=CI" alt="CI" />
    </a>
    <a href="https://diaszano.github.io/cltplus">
      <img src="https://img.shields.io/github/actions/workflow/status/Diaszano/cltplus/deploy.yml?style=flat-square&label=GitHub%20Pages" alt="GitHub Pages" />
    </a>
    <a href="https://github.com/Diaszano/cltplus/tags">
      <img src="https://img.shields.io/github/v/tag/Diaszano/cltplus?style=flat-square&label=version&color=1F4FD8" alt="Version" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/github/license/Diaszano/cltplus?style=flat-square&label=license&color=1F4FD8" alt="MIT License" />
    </a>
  </p>
</div>

---

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/preview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/preview-light.png" />
    <img
      src="docs/assets/preview-light.png"
      alt="CLT+ interface showing the net salary calculator"
      width="800"
    />
  </picture>
</div>

<details>
<summary>Compare the light and dark themes</summary>

| Light theme                                           | Dark theme                                          |
| ----------------------------------------------------- | --------------------------------------------------- |
| ![CLT+ in light theme](docs/assets/preview-light.png) | ![CLT+ in dark theme](docs/assets/preview-dark.png) |

</details>

> [!NOTE]
> CLT (Consolidação das Leis do Trabalho) is Brazil's labor code for formal employment. The site itself is in Portuguese.

## Available tools

| Tool                             | What it calculates                                                                                                                                                                                                             | Link                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| **Net salary**                   | Gross pay, deductions and net pay with progressive INSS and 2026 IRRF (legal or simplified deduction, exemption up to R$ 5,000 and reduction up to R$ 7,350), extra earnings, transit pass capped at 6%, alimony and absences. | [`/salario-liquido`](https://diaszano.github.io/cltplus/salario-liquido)       |
| **13th salary**                  | 1st and 2nd installments with proportional months, INSS and exclusive withholding IRRF.                                                                                                                                        | [`/decimo-terceiro`](https://diaszano.github.io/cltplus/decimo-terceiro)       |
| **Vacation pay**                 | 5 to 30 days of vacation + 1/3 bonus, average of variable pay, selling up to 10 days, 13th salary advance and payment deadline (CLT art. 145).                                                                                 | [`/ferias`](https://diaszano.github.io/cltplus/ferias)                         |
| **Salary in the vacation month** | Timeline of what lands in your account before and after vacation: vacation receipt, optional advance and salary balance, with INSS split across competence months.                                                             | [`/salario-mes-ferias`](https://diaszano.github.io/cltplus/salario-mes-ferias) |
| **Best vacation dates**          | Valid splits into 1 to 3 periods (CLT arts. 134 and 135) that combine holidays and weekends for more days off. Exports the periods to your calendar (`.ics`).                                                                  | [`/melhor-data-ferias`](https://diaszano.github.io/cltplus/melhor-data-ferias) |
| **Overtime**                     | 50% and 100% overtime, night hours with the reduced 52m30s hour, weekly rest (DSR) reflection and the month's INSS and IRRF impact.                                                                                            | [`/hora-extra`](https://diaszano.github.io/cltplus/hora-extra)                 |
| **Hourly rate**                  | Gross and net hourly, daily, per-minute, overtime and night rates from salary and schedule (5x2, 6x1, 12x36 or custom).                                                                                                        | [`/valor-hora`](https://diaszano.github.io/cltplus/valor-hora)                 |
| **Termination**                  | Salary balance, proportional notice (Law 12,506/2011), vacation + 1/3, proportional 13th salary, taxes and FGTS for dismissal without cause, resignation, dismissal for cause and mutual agreement.                            | [`/rescisao`](https://diaszano.github.io/cltplus/rescisao)                     |
| **Compare offers**               | Compares two CLT offers (net pay, benefits and monthly difference) or finds the yearly equivalence between CLT and PJ (contractor).                                                                                            | [`/comparar-propostas`](https://diaszano.github.io/cltplus/comparar-propostas) |

There is also a [**CLT and deductions guide**](https://diaszano.github.io/cltplus/guia) that explains each payslip line and links to the official sources.

## Highlights

- **Privacy**: calculations run on the device, with no server, sign-up or data upload. In Settings (Configurações), turn on “Simular sem salvar” for a temporary simulation and use “Apagar meus dados deste aparelho” on shared devices. You can also pick the color palette there.
- **Official 2026 tables**: INSS and IRRF based on Portaria Interministerial MPS/MF nº 13/2026 and Law 15,270/2025, with the effective period shown on every result.
- **Holidays for 10 capitals**: the best-dates tool uses national holidays plus local ones for Belo Horizonte, São Paulo, Rio de Janeiro, Brasília, Curitiba, Porto Alegre, Salvador, Recife, Fortaleza and Florianópolis.
- **Accessible and responsive**: WCAG 2.2 AA contrast, automatic light/dark theme with a manual toggle and a mobile-first layout.
- **Isolated, tested calculation engine**: labor rules in plain TypeScript (`src/lib/`), decoupled from the UI and checked with `bun test`.

> [!NOTE]
> The values shown are **educational estimates** and do not replace the official calculation from HR or payroll.

## Run locally

### Prerequisites

- [Bun](https://bun.sh/) `1.4.5`
- [actionlint](https://github.com/rhysd/actionlint) and [ShellCheck](https://www.shellcheck.net/), to check the workflows

The exact versions are in [`mise.toml`](mise.toml). With [mise](https://mise.jdx.dev/), install everything with `mise install`. The project does not need Node.js.

### Install and run

This is a static site. It **needs no `.env` file** and no external services.

```bash
git clone https://github.com/Diaszano/cltplus.git
cd cltplus
bun install
bun run dev
```

### Available scripts

| Command                                   | Description                                                  |
| ----------------------------------------- | ------------------------------------------------------------ |
| `bun run dev`                             | Starts the Astro dev server                                  |
| `bun run build`                           | Builds the static site into `dist/`                          |
| `bun run test`                            | Runs the unit tests (`TZ=America/Sao_Paulo bun test`)        |
| `bun run test:e2e`                        | Builds the site and runs the browser tests (Playwright)      |
| `bun run typecheck`                       | Runs `astro sync && tsc --noEmit`                            |
| `bun run lint` / `bun run lint:fix`       | Checks or fixes lint with ESLint                             |
| `bun run lint:actions`                    | Checks the GitHub Actions workflows with actionlint          |
| `bun run format:check` / `bun run format` | Checks or formats code with Prettier                         |
| `bun run check:branch`                    | Validates the current branch name                            |
| `bun run docker:up`                       | Builds the image and starts the container (`docker compose`) |
| `bun run docker:down`                     | Stops and removes the container                              |
| `bun run docker:restart`                  | Restarts the container without rebuilding                    |

## Docker

The image builds the site with Bun and serves it with nginx, with a healthcheck at `/health`, gzip and long-lived caching for hashed assets.

**From source** (requires Docker with Compose):

```bash
bun run docker:up
```

The site is served at <http://localhost:8080/cltplus/>. To stop it, run `bun run docker:down`.

**Using the published image**: every release publishes the image to GitHub Container Registry with the tags `latest`, `<version>` and `<major>.<minor>`.

```bash
docker run -d -p 8080:8080 ghcr.io/diaszano/cltplus:latest
```

## Documentation

| Guide                                              | What's inside                                                 |
| -------------------------------------------------- | ------------------------------------------------------------- |
| [Architecture](docs/en/architecture.md)            | Layers, tool map, tables by effective period and privacy      |
| [Calculation rules](docs/en/calculations.md)       | 2026 tables and how each calculator reaches its result        |
| [Development](docs/en/development.md)              | Environment, tests, conventions and how to extend the project |
| [Deployment and operations](docs/en/deployment.md) | GitHub Pages, releases, Docker and table updates              |

In short: calculation rules live in plain TypeScript under `src/lib/`, with no dependency on the DOM or Astro, and the scripts in `src/scripts/` only wire the forms to them. INSS and IRRF tables are versioned by effective period in [`src/lib/tables/generated.json`](src/lib/tables/generated.json), and a weekly workflow opens a PR when the official sources change.

```mermaid
flowchart LR
  Pages["Astro pages<br/>(src/pages)"] --> Scripts["Form scripts<br/>(src/scripts)"]
  Scripts --> Lib["Calculation modules<br/>(src/lib)"]
  Lib --> Tables["Tables by effective period<br/>(src/lib/tables)"]
  Lib --> Holidays["Calendar and holidays<br/>(src/lib/calendar)"]
```

<details>
<summary>Project structure</summary>

```text
.
├── .github/workflows/       # CI, deploy (GitHub Pages), release + Docker image and official sources
├── docs/
│   ├── pt-br/ · en/         # Project documentation
│   ├── assets/              # UI screenshots (light and dark)
│   ├── PRODUCT.md           # Product context
│   └── DESIGN.md            # Design system
├── public/                  # Static assets (favicon.svg, og-image.png)
├── scripts/                 # Branch validation and official source checks
├── src/
│   ├── components/          # Reusable Astro components
│   ├── layouts/             # Base layout with light/dark theme
│   ├── lib/                 # Calculation engine, tables and calendar
│   ├── pages/               # Static site routes
│   ├── scripts/             # Client-side form interactivity
│   └── styles/              # Tokens and global styles
├── tests/                   # Bun unit tests
├── Dockerfile               # Bun build + nginx
├── nginx.conf               # Caching, gzip, headers and healthcheck
└── compose.yml              # Local service on port 8080
```

</details>

## Contributing

1. Branch off `main` using `<type>/<kebab-case-description>` (e.g. `feat/decimo-terceiro`, `fix/arredondamento-inss`). Direct commits to `main` are blocked.
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) in commit messages and the Pull Request title.
3. [Lefthook](lefthook.yml) installs the hooks on `bun install` and runs formatting, lint, commitlint, typecheck and tests.
4. Before opening the PR, run the full suite (more in [Development](docs/en/development.md)):

```bash
bun run format:check && bun run lint && bun run typecheck && bun run test && bun run build
```

## License

Distributed under the [MIT](LICENSE) license.

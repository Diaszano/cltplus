# Development

[Versão em português](../pt-br/desenvolvimento.md) · [Index](../README.md)

## Environment

| Tool       | Version  |
| ---------- | -------- |
| Bun        | `1.4.5`  |
| actionlint | `1.7.12` |
| ShellCheck | `0.11.0` |

Versions are pinned in [`mise.toml`](../../mise.toml). With [mise](https://mise.jdx.dev/), run `mise install`. The project does not need Node.js: Bun runs everything, including scripts that call `node`. Only the release uses Node, installed in the workflow itself (see [Deployment and operations](deployment.md#releases)).

```bash
git clone https://github.com/Diaszano/cltplus.git
cd cltplus
bun install   # also installs the Lefthook hooks
bun run dev   # http://localhost:4321/cltplus
```

The site uses `base: '/cltplus'` ([`astro.config.mjs`](../../astro.config.mjs)), so local routes start at `/cltplus`. Use `withBase()` (`src/lib/url.ts`) when building links and file paths.

## Scripts

| Command                                                | What it does                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------- |
| `bun run dev`                                          | Development server                                            |
| `bun run build`                                        | Builds the site into `dist/`                                  |
| `bun run test`                                         | Tests with `TZ=America/Sao_Paulo`                             |
| `bun run test:e2e`                                     | Builds the site and runs the browser tests in `tests/e2e/`    |
| `bun run typecheck`                                    | `astro sync && tsc --noEmit`                                  |
| `bun run lint` / `bun run lint:fix`                    | ESLint                                                        |
| `bun run lint:actions`                                 | actionlint on the workflows (uses ShellCheck on `run` blocks) |
| `bun run format:check` / `bun run format`              | Prettier                                                      |
| `bun run check:branch`                                 | Validates the branch name                                     |
| `bun run docker:up` / `docker:down` / `docker:restart` | Starts, stops or restarts the local container                 |

> [!IMPORTANT]
> Run tests with `bun run test`, not plain `bun test`. Several rules depend on the local date, and the script pins the time zone to `America/Sao_Paulo`.

## Conventions

- **Branches:** `<type>/<kebab-case-description>`, with type one of `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `hotfix`, `ci`, `build`, `perf`, `style` and `revert`. Direct commits to `main` are blocked.
- **Commits and PR title:** [Conventional Commits](https://www.conventionalcommits.org/). The type sets the next version: `feat` bumps minor, `fix` bumps patch.
- **Code and comments:** in English. UI copy: in Portuguese.
- **Formatting:** Prettier (single quotes, 100 columns). Lint: ESLint with `typescript-eslint` and `eslint-plugin-astro`.

### Hooks (Lefthook)

| Stage        | What runs                                                                         |
| ------------ | --------------------------------------------------------------------------------- |
| `pre-commit` | Branch name, Prettier and ESLint on staged files; actionlint on changed workflows |
| `commit-msg` | commitlint                                                                        |
| `pre-push`   | Typecheck and tests                                                               |

Before opening a PR, run the same checks as CI:

```bash
bun run format:check && bun run lint && bun run typecheck && bun run test && bun run build
```

## Extending the project

### New calculator

1. Write the rule in `src/lib/<name>.ts` without touching the DOM, and cover it with tests in `tests/<name>.test.ts`.
2. If the form needs validation, add it to `src/lib/validation.ts`.
3. Create the client script in `src/scripts/<name>.ts`, reusing `src/scripts/form.ts` and `src/scripts/persist.ts`.
4. Create the page in `src/pages/<route>.astro` with the existing components (`Field`, `TaxPeriodFields`, `ResultCard`…).
5. Register the tool in `src/lib/tools.ts` so it shows up on the home page and in the menu.

### New INSS/IRRF period

The official-sources workflow usually opens the PR by itself (see [Deployment and operations](deployment.md#automatic-table-updates)). To edit by hand, add a rule to `src/lib/tables/generated.json` with `from`, an optional `through`, `source` and the brackets. Then run `bun run test`.

### New city with holidays

In `src/lib/calendar/holidays.ts`:

1. Add the identifier to the `HolidayCity` type and to the `HOLIDAY_CITIES` list.
2. Register the city's local holidays, citing the law in a comment.
3. Cover the cases in `tests/holidays.test.ts`.

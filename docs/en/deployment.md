# Deployment and operations

[Versão em português](../pt-br/publicacao.md) · [Index](../README.md)

## Overview

```mermaid
flowchart LR
  PR["Pull Request"] -->|ci.yml| Checks["Format, lint,<br/>typecheck, tests, build"]
  PR -->|merge| Main["main"]
  Main -->|ci.yml| MainChecks["CI on main"]
  MainChecks -->|deploy.yml, if green| Pages["GitHub Pages"]
  Main -->|release.yml| Release["semantic-release"]
  Release --> Changelog["Release PR<br/>(CHANGELOG + version)"]
  Release --> Image["ghcr.io/diaszano/cltplus"]
  Cron["Every Tuesday"] -->|payroll-sources.yml| TablesPR["PR with new tables"]
  Monday["Every Monday"] -->|mise-tools.yml| ToolsPR["PR with new tools"]
```

| Workflow                                                             | When it runs                  | What it does                                                                                                                                                                                      |
| -------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](../../.github/workflows/ci.yml)                           | PRs and pushes to `main`      | Validates the PR's branch and commits; runs format, lint, actionlint, typecheck, tests and build; browser tests; Docker image build and smoke test                                                |
| [`deploy.yml`](../../.github/workflows/deploy.yml)                   | After CI on `main`, or manual | Publishes the site to GitHub Pages, only if CI passed                                                                                                                                             |
| [`release.yml`](../../.github/workflows/release.yml)                 | Push to `main` or manual      | Creates the version, changelog and Docker image                                                                                                                                                   |
| [`payroll-sources.yml`](../../.github/workflows/payroll-sources.yml) | Every Tuesday and manual      | Checks the official tables and opens a PR when they change                                                                                                                                        |
| [`mise-tools.yml`](../../.github/workflows/mise-tools.yml)           | Every Monday and manual       | Updates the tools in `mise.toml` (Bun, actionlint, ShellCheck) and the Bun image in the `Dockerfile`, validates everything and opens a PR. Dependabot handles the rest (`.github/dependabot.yml`) |

## Site (GitHub Pages)

Once CI passes on a push to `main`, `deploy.yml` builds that same commit and publishes to <https://diaszano.github.io/cltplus>. The `/cltplus` path comes from `base` in [`astro.config.mjs`](../../astro.config.mjs); if the site moves, update `site` and `base` there.

## Releases

[`release.yml`](../../.github/workflows/release.yml):

1. Runs tests and the build.
2. Installs Node.js LTS (only in this job: semantic-release requires real Node and its plugin calls `npm`) and runs semantic-release, which reads the commits since the last tag and creates the `vX.Y.Z` tag and GitHub release.
3. Opens and merges a `chore(release): X.Y.Z` PR with the updated `package.json` and `CHANGELOG.md`.
4. Publishes the Docker image.

Only `feat` and `fix` commits (or ones with `BREAKING CHANGE`) create a version. `docs`, `chore` and similar commits produce no release and no image.

## Docker

The image has two stages: the build runs with Bun and the output is served by nginx ([`Dockerfile`](../../Dockerfile), [`nginx.conf`](../../nginx.conf)).

| Behavior    | Detail                                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Path        | The site lives at `/cltplus/`; `/` redirects there                                                                              |
| Caching     | `/cltplus/_astro/*` (hashed files): 1 year, `immutable`. Everything else: `no-cache`                                            |
| Security    | Runs as non-root (`nginx-unprivileged`, port 8080), `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, nginx version hidden |
| Healthcheck | `GET /health` every 30s                                                                                                         |

**Run locally** from source:

```bash
bun run docker:up      # http://localhost:8080/cltplus/
bun run docker:down
```

**Use the published image:** every release publishes `ghcr.io/diaszano/cltplus` with the tags `latest`, `X.Y.Z` and `X.Y`.

```bash
docker run -d -p 8080:8080 ghcr.io/diaszano/cltplus:latest
```

> [!NOTE]
> On GHCR, a new package starts private. To allow `docker pull` without logging in, make it public under _Packages → cltplus → Package settings_.

## Automatic table updates

[`payroll-sources.yml`](../../.github/workflows/payroll-sources.yml) runs every Tuesday and can be triggered from the Actions tab. It runs `scripts/check-payroll-sources.ts`, which:

1. Downloads the official INSS and IRRF tables and compares them with `src/lib/tables/generated.json`.
2. If something changed, writes the proposal, runs tests and typecheck and opens or updates a PR on the `ci/update-payroll-tables` branch.
3. If a table is missing or the data is incomplete, it fails without touching the published tables.

To check locally:

```bash
bun scripts/check-payroll-sources.ts            # compare only
bun scripts/check-payroll-sources.ts --write    # write the proposal
bun scripts/check-payroll-sources.ts --article  # compare CLT arts. 462 and 473 with scripts/clt-articles.json
```

## Secrets

GitHub does not trigger workflows on pushes and PRs made with `GITHUB_TOKEN`. Without a personal token, the automated PRs open without CI and cannot be merged, because the `main` ruleset requires the `pr-checks` and `quality` checks.

| Secret             | Required    | Used by                                 | Purpose                                                        |
| ------------------ | ----------- | --------------------------------------- | -------------------------------------------------------------- |
| `GITHUB_TOKEN`     | automatic   | all                                     | Deploy, image push and anything that needn't trigger workflows |
| `RELEASE_TOKEN`    | recommended | `release.yml`                           | Tag, GitHub release and release PR with CI                     |
| `AUTOMATION_TOKEN` | recommended | `payroll-sources.yml`, `mise-tools.yml` | Automated table and tool PRs with CI                           |

Both are _fine-grained personal access tokens_ scoped to **this repository only**:

| Permission (Repository) | `RELEASE_TOKEN` | `AUTOMATION_TOKEN` |
| ----------------------- | --------------- | ------------------ |
| Contents                | Read and write  | Read and write     |
| Pull requests           | Read and write  | Read and write     |
| Issues                  | Read and write  | —                  |
| Metadata                | Read            | Read               |

- **Issues** is only needed for releases: semantic-release comments on the issues and PRs included in each version.
- Neither needs **Workflows**, because the automated PRs never touch `.github/workflows/`.
- The release PR uses auto-merge: turn on _Allow auto-merge_ under _Settings → General_.
- Fine-grained tokens expire within a year. Note the date to renew them.

Without the tokens, the workflows fall back to `GITHUB_TOKEN`, and the repository must allow GitHub Actions to create PRs (_Settings → Actions → General_).

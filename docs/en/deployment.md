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
  Release --> Changelog["Commit on main<br/>(CHANGELOG + version, [skip ci])"]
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

On every push to `main`, [`release.yml`](../../.github/workflows/release.yml):

1. Generates a 1-hour token from the release GitHub App (see [Secrets](#secrets)).
2. Runs tests and the build.
3. Installs Node.js LTS (only in this job: semantic-release requires real Node and its plugin calls `npm`) and runs semantic-release, which:
   - works out the version from the commits since the last tag;
   - updates `CHANGELOG.md` and `package.json` and commits `chore(release): X.Y.Z [skip ci]` straight to `main`, authored by the app's bot;
   - tags that commit `vX.Y.Z` and creates the GitHub release.
4. Publishes the Docker image from the tag.

There is no release PR: the app is on the `main` ruleset's bypass list, so only it can commit directly. `[skip ci]` keeps the release commit from triggering another release or CI.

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

Workflows that write to the repository use a **GitHub App** instead of personal tokens. GitHub does not trigger workflows on pushes and PRs made with `GITHUB_TOKEN`; with the app token, automated PRs run CI as usual, and the release can commit to `main` through the ruleset bypass.

| Name                      | Kind      | Used by                                                |
| ------------------------- | --------- | ------------------------------------------------------ |
| `RELEASE_APP_CLIENT_ID`   | variable  | `release.yml`, `payroll-sources.yml`, `mise-tools.yml` |
| `RELEASE_APP_PRIVATE_KEY` | secret    | `release.yml`, `payroll-sources.yml`, `mise-tools.yml` |
| `GITHUB_TOKEN`            | automatic | CI, deploy and Docker image push                       |

On every run, `actions/create-github-app-token` exchanges the key for a token that lasts 1 hour.

### Setting up the app in a repository

The app ([Diaszano Release Bot](https://github.com/settings/apps/diaszano-release-bot)) is generic and serves several repositories:

1. **App permissions** (Repository): Contents, Issues and Pull requests read and write; Metadata read.
2. **Installation:** under _Install App → Configure_, add the repository.
3. **Variable and secret:** store the app's Client ID as the `RELEASE_APP_CLIENT_ID` variable and the private key as the `RELEASE_APP_PRIVATE_KEY` secret.
4. **Ruleset:** add the app to the `main` ruleset's _Bypass list_ so releases can commit directly.

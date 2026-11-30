# Publicação e operação

[English version](../en/deployment.md) · [Índice](../README.md)

## Visão geral

```mermaid
flowchart LR
  PR["Pull Request"] -->|ci.yml| Checks["Formatação, lint,<br/>typecheck, testes, build"]
  PR -->|merge| Main["main"]
  Main -->|ci.yml| MainChecks["CI na main"]
  MainChecks -->|deploy.yml, se passar| Pages["GitHub Pages"]
  Main -->|release.yml| Release["semantic-release"]
  Release --> Changelog["Commit na main<br/>(CHANGELOG + versão, [skip ci])"]
  Release --> Image["ghcr.io/diaszano/cltplus"]
  Cron["Toda terça"] -->|payroll-sources.yml| TablesPR["PR com tabelas novas"]
  Monday["Toda segunda"] -->|mise-tools.yml| ToolsPR["PR com ferramentas novas"]
```

| Workflow                                                             | Quando roda                      | O que faz                                                                                                                                                                             |
| -------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](../../.github/workflows/ci.yml)                           | PR e push na `main`              | Valida branch e commits do PR; roda formatação, lint, actionlint, typecheck, testes e build; testes de navegador; build e smoke test da imagem Docker                                 |
| [`deploy.yml`](../../.github/workflows/deploy.yml)                   | Depois do CI na `main` ou manual | Publica o site no GitHub Pages, só se o CI passou                                                                                                                                     |
| [`release.yml`](../../.github/workflows/release.yml)                 | Push na `main` ou manual         | Gera versão, changelog e imagem Docker                                                                                                                                                |
| [`payroll-sources.yml`](../../.github/workflows/payroll-sources.yml) | Toda terça e manual              | Confere as tabelas oficiais e abre PR quando mudam                                                                                                                                    |
| [`mise-tools.yml`](../../.github/workflows/mise-tools.yml)           | Toda segunda e manual            | Atualiza as ferramentas do `mise.toml` (Bun, actionlint, ShellCheck) e a imagem do Bun no `Dockerfile`, valida tudo e abre PR. O Dependabot cuida do resto (`.github/dependabot.yml`) |

## Site (GitHub Pages)

Depois que o CI passa num push na `main`, o `deploy.yml` builda aquele mesmo commit e publica em <https://diaszano.github.io/cltplus>. O caminho `/cltplus` vem do `base` do [`astro.config.mjs`](../../astro.config.mjs); se o site mudar de endereço, ajuste `site` e `base` ali.

## Releases

O [`release.yml`](../../.github/workflows/release.yml), a cada push na `main`:

1. Gera um token de 1 hora do GitHub App de release (veja [Segredos](#segredos)).
2. Roda os testes e o build.
3. Instala o Node.js LTS (só neste job: o semantic-release exige Node de verdade e o plugin dele chama o `npm`) e roda o semantic-release, que:
   - calcula a versão a partir dos commits desde a última tag;
   - atualiza o `CHANGELOG.md` e o `package.json` e faz um commit `chore(release): X.Y.Z [skip ci]` direto na `main`, assinado pelo bot do App;
   - cria a tag `vX.Y.Z` nesse commit e o GitHub Release.
4. Publica a imagem Docker a partir da tag.

Não há PR de release: o App está no bypass do ruleset da `main`, então só ele consegue commitar direto. O `[skip ci]` evita que o commit de release dispare outro release ou o CI.

Só commits `feat` e `fix` (ou com `BREAKING CHANGE`) geram versão. Commits `docs`, `chore` etc. não geram release nem imagem.

## Docker

A imagem tem duas etapas: o build roda com Bun e o resultado é servido pelo nginx ([`Dockerfile`](../../Dockerfile), [`nginx.conf`](../../nginx.conf)).

| Comportamento | Detalhe                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Caminho       | O site fica em `/cltplus/`; `/` redireciona para lá                                                                             |
| Cache         | `/cltplus/_astro/*` (arquivos com hash): 1 ano, `immutable`. O resto: `no-cache`                                                |
| Segurança     | Roda sem root (`nginx-unprivileged`, porta 8080), `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, versão do nginx oculta |
| Healthcheck   | `GET /health` a cada 30s                                                                                                        |

**Rodar localmente** a partir do código:

```bash
bun run docker:up      # http://localhost:8080/cltplus/
bun run docker:down
```

**Usar a imagem publicada:** cada release publica `ghcr.io/diaszano/cltplus` com as tags `latest`, `X.Y.Z` e `X.Y`.

```bash
docker run -d -p 8080:8080 ghcr.io/diaszano/cltplus:latest
```

> [!NOTE]
> No GHCR, um pacote novo nasce privado. Para permitir `docker pull` sem login, deixe-o público em _Packages → cltplus → Package settings_.

## Atualização automática das tabelas

O [`payroll-sources.yml`](../../.github/workflows/payroll-sources.yml) roda toda terça e pode ser disparado pela aba Actions. Ele executa `scripts/check-payroll-sources.ts`, que:

1. Baixa as tabelas oficiais de INSS e IRRF e compara com `src/lib/tables/generated.json`.
2. Se houver mudança, grava a proposta, roda testes e typecheck e abre ou atualiza um PR na branch `ci/update-payroll-tables`.
3. Se faltar tabela ou os dados vierem incompletos, falha sem tocar nas tabelas publicadas.

Para conferir localmente:

```bash
bun scripts/check-payroll-sources.ts            # só compara
bun scripts/check-payroll-sources.ts --write    # grava a proposta
bun scripts/check-payroll-sources.ts --article  # compara os arts. 462 e 473 da CLT com scripts/clt-articles.json
```

## Segredos

Os workflows que escrevem no repositório usam um **GitHub App** em vez de tokens pessoais. O GitHub não dispara workflows em pushes e PRs feitos com o `GITHUB_TOKEN`; com o token do App, os PRs automáticos rodam o CI normalmente, e o release consegue commitar na `main` pelo bypass do ruleset.

| Nome                      | Tipo       | Usado por                                              |
| ------------------------- | ---------- | ------------------------------------------------------ |
| `RELEASE_APP_CLIENT_ID`   | variable   | `release.yml`, `payroll-sources.yml`, `mise-tools.yml` |
| `RELEASE_APP_PRIVATE_KEY` | secret     | `release.yml`, `payroll-sources.yml`, `mise-tools.yml` |
| `GITHUB_TOKEN`            | automático | CI, deploy e push da imagem Docker                     |

A cada execução, a action `actions/create-github-app-token` troca a chave por um token que vale 1 hora.

### Configurar o App num repositório

O App ([Diaszano Release Bot](https://github.com/settings/apps/diaszano-release-bot)) é genérico e serve a vários repositórios:

1. **Permissões do App** (Repository): Contents, Issues e Pull requests com leitura e escrita; Metadata com leitura.
2. **Instalação:** em _Install App → Configure_, adicione o repositório.
3. **Variable e secret:** cadastre o Client ID do App como variable `RELEASE_APP_CLIENT_ID` e a private key como secret `RELEASE_APP_PRIVATE_KEY`.
4. **Ruleset:** adicione o App à _Bypass list_ do ruleset da `main`, para o release commitar direto.

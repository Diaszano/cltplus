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
  Release --> Changelog["PR de release<br/>(CHANGELOG + versão)"]
  Release --> Image["ghcr.io/diaszano/cltplus"]
  Cron["Toda terça"] -->|payroll-sources.yml| TablesPR["PR com tabelas novas"]
  Monday["Toda segunda"] -->|mise-tools.yml| ToolsPR["PR com ferramentas novas"]
```

| Workflow                                                             | Quando roda                      | O que faz                                                                                                                                                                             |
| -------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](../../.github/workflows/ci.yml)                           | PR e push na `main`              | Valida branch e commits do PR; roda formatação, lint, actionlint, typecheck, testes e build                                                                                           |
| [`deploy.yml`](../../.github/workflows/deploy.yml)                   | Depois do CI na `main` ou manual | Publica o site no GitHub Pages, só se o CI passou                                                                                                                                     |
| [`release.yml`](../../.github/workflows/release.yml)                 | Push na `main` ou manual         | Gera versão, changelog e imagem Docker                                                                                                                                                |
| [`payroll-sources.yml`](../../.github/workflows/payroll-sources.yml) | Toda terça e manual              | Confere as tabelas oficiais e abre PR quando mudam                                                                                                                                    |
| [`mise-tools.yml`](../../.github/workflows/mise-tools.yml)           | Toda segunda e manual            | Atualiza as ferramentas do `mise.toml` (Bun, actionlint, ShellCheck) e a imagem do Bun no `Dockerfile`, valida tudo e abre PR. O Dependabot cuida do resto (`.github/dependabot.yml`) |

## Site (GitHub Pages)

Depois que o CI passa num push na `main`, o `deploy.yml` builda aquele mesmo commit e publica em <https://diaszano.github.io/cltplus>. O caminho `/cltplus` vem do `base` do [`astro.config.mjs`](../../astro.config.mjs); se o site mudar de endereço, ajuste `site` e `base` ali.

## Releases

O [`release.yml`](../../.github/workflows/release.yml):

1. Roda os testes e o build.
2. Instala o Node.js LTS (só neste job: o semantic-release exige Node de verdade e o plugin dele chama o `npm`) e roda o semantic-release, que lê os commits desde a última tag, cria a tag `vX.Y.Z` e o release no GitHub.
3. Abre e mergeia um PR `chore(release): X.Y.Z` com o `package.json` e o `CHANGELOG.md` atualizados.
4. Publica a imagem Docker.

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

O GitHub não dispara workflows em pushes e PRs feitos com o `GITHUB_TOKEN`. Sem um token pessoal, os PRs automáticos abrem sem CI e não podem ser mergeados, porque o ruleset da `main` exige os checks `pr-checks` e `quality`.

| Segredo            | Obrigatório | Usado por                               | Para quê                                                           |
| ------------------ | ----------- | --------------------------------------- | ------------------------------------------------------------------ |
| `GITHUB_TOKEN`     | automático  | todos                                   | Deploy, push da imagem e o que não precisa disparar outro workflow |
| `RELEASE_TOKEN`    | recomendado | `release.yml`                           | Tag, GitHub Release e PR de release com CI                         |
| `AUTOMATION_TOKEN` | recomendado | `payroll-sources.yml`, `mise-tools.yml` | PRs automáticos de tabelas e de ferramentas com CI                 |

Os dois são _fine-grained personal access tokens_ com acesso **só a este repositório**:

| Permissão (Repository) | `RELEASE_TOKEN` | `AUTOMATION_TOKEN` |
| ---------------------- | --------------- | ------------------ |
| Contents               | Read and write  | Read and write     |
| Pull requests          | Read and write  | Read and write     |
| Issues                 | Read and write  | —                  |
| Metadata               | Read            | Read               |

- **Issues** só é necessário no release: o semantic-release comenta nas issues e PRs incluídos em cada versão.
- Nenhum precisa de **Workflows**, porque os PRs automáticos não alteram `.github/workflows/`.
- O PR de release usa auto-merge: ligue _Allow auto-merge_ em _Settings → General_.
- Tokens fine-grained expiram em até 1 ano. Anote a data para renovar.

Sem os tokens, os workflows caem no `GITHUB_TOKEN`, e o repositório precisa permitir que o GitHub Actions crie PRs (_Settings → Actions → General_).

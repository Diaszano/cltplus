# Desenvolvimento

[English version](../en/development.md) · [Índice](../README.md)

## Ambiente

| Ferramenta | Versão   |
| ---------- | -------- |
| Bun        | `1.4.5`  |
| actionlint | `1.7.12` |
| ShellCheck | `0.11.0` |

As versões ficam em [`mise.toml`](../../mise.toml). Com o [mise](https://mise.jdx.dev/), rode `mise install`. O projeto não precisa de Node.js: o Bun roda tudo, inclusive os scripts que chamam `node`. Só o release usa Node, instalado no próprio workflow (veja [Publicação e operação](publicacao.md#releases)).

```bash
git clone https://github.com/Diaszano/cltplus.git
cd cltplus
bun install   # também instala os hooks do Lefthook
bun run dev   # http://localhost:4321/cltplus
```

O site usa `base: '/cltplus'` ([`astro.config.mjs`](../../astro.config.mjs)), então as rotas locais começam em `/cltplus`. Use `withBase()` (`src/lib/url.ts`) ao montar links e caminhos de arquivos.

## Scripts

| Comando                                                | O que faz                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------ |
| `bun run dev`                                          | Servidor de desenvolvimento                                  |
| `bun run build`                                        | Gera o site em `dist/`                                       |
| `bun run test`                                         | Testes com `TZ=America/Sao_Paulo`                            |
| `bun run test:e2e`                                     | Builda o site e roda os testes de navegador em `tests/e2e/`  |
| `bun run typecheck`                                    | `astro sync && tsc --noEmit`                                 |
| `bun run lint` / `bun run lint:fix`                    | ESLint                                                       |
| `bun run lint:actions`                                 | actionlint nos workflows (usa o ShellCheck nos blocos `run`) |
| `bun run format:check` / `bun run format`              | Prettier                                                     |
| `bun run check:branch`                                 | Valida o nome da branch                                      |
| `bun run docker:up` / `docker:down` / `docker:restart` | Sobe, derruba ou reinicia o container local                  |

> [!IMPORTANT]
> Rode os testes com `bun run test`, não com `bun test` direto. Várias regras dependem da data local, e o script fixa o fuso em `America/Sao_Paulo`.

## Convenções

- **Branches:** `<tipo>/<descricao-em-kebab-case>`, com tipo entre `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `hotfix`, `ci`, `build`, `perf`, `style` e `revert`. Commits direto na `main` são bloqueados.
- **Commits e título do PR:** [Conventional Commits](https://www.conventionalcommits.org/). O tipo define a próxima versão: `feat` gera minor, `fix` gera patch.
- **Código e comentários:** em inglês. Textos de interface: em português.
- **Formatação:** Prettier (aspas simples, 100 colunas). Lint: ESLint com `typescript-eslint` e `eslint-plugin-astro`.

### Hooks (Lefthook)

| Momento      | O que roda                                                                                |
| ------------ | ----------------------------------------------------------------------------------------- |
| `pre-commit` | Nome da branch, Prettier e ESLint nos arquivos staged; actionlint nos workflows alterados |
| `commit-msg` | commitlint                                                                                |
| `pre-push`   | Typecheck e testes                                                                        |

Antes de abrir um PR, rode a mesma verificação do CI:

```bash
bun run format:check && bun run lint && bun run typecheck && bun run test && bun run build
```

## Como estender

### Nova calculadora

1. Escreva a regra em `src/lib/<nome>.ts`, sem acessar DOM, e cubra com testes em `tests/<nome>.test.ts`.
2. Se o formulário tiver validação, adicione-a em `src/lib/validation.ts`.
3. Crie o script de cliente em `src/scripts/<nome>.ts`, reaproveitando `src/scripts/form.ts` e `src/scripts/persist.ts`.
4. Crie a página em `src/pages/<rota>.astro` com os componentes existentes (`Field`, `TaxPeriodFields`, `ResultCard`…).
5. Registre a ferramenta em `src/lib/tools.ts` para ela aparecer na home e no menu.

### Nova vigência de INSS/IRRF

Normalmente o workflow de fontes oficiais abre o PR sozinho (veja [Publicação e operação](publicacao.md#atualização-automática-das-tabelas)). Para editar à mão, adicione uma regra em `src/lib/tables/generated.json` com `from`, `through` (opcional), `source` e as faixas. Rode `bun run test` em seguida.

### Nova cidade com feriados

Em `src/lib/calendar/holidays.ts`:

1. Adicione o identificador ao tipo `HolidayCity` e à lista `HOLIDAY_CITIES`.
2. Cadastre os feriados locais da cidade, citando a lei em um comentário.
3. Cubra os casos em `tests/holidays.test.ts`.

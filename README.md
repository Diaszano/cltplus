<div align="center">
  <img src="public/favicon.svg" alt="Logo do CLT+" width="72" />
  <h1>CLT+</h1>
  <p>
    Calculadoras CLT gratuitas que rodam 100% no navegador: salário líquido, 13º, férias, hora extra, rescisão e mais, com as tabelas oficiais de INSS e IRRF de 2026.
  </p>
  <p>
    <a href="https://diaszano.github.io/cltplus"><strong>Acessar o site</strong></a> ·
    <a href="#ferramentas-disponíveis">Ferramentas</a> ·
    <a href="#rodar-localmente">Rodar localmente</a> ·
    <a href="#docker">Docker</a> ·
    <a href="#documentação">Documentação</a> ·
    <a href="#contribuindo">Contribuindo</a>
  </p>
  <p>
    <strong>Português</strong> · <a href="README-EN.md">English</a>
  </p>
  <p>
    <a href="https://github.com/Diaszano/cltplus/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/Diaszano/cltplus/ci.yml?style=flat-square&label=CI" alt="CI" />
    </a>
    <a href="https://diaszano.github.io/cltplus">
      <img src="https://img.shields.io/github/actions/workflow/status/Diaszano/cltplus/deploy.yml?style=flat-square&label=GitHub%20Pages" alt="GitHub Pages" />
    </a>
    <a href="https://github.com/Diaszano/cltplus/tags">
      <img src="https://img.shields.io/github/v/tag/Diaszano/cltplus?style=flat-square&label=vers%C3%A3o&color=1F4FD8" alt="Versão" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/github/license/Diaszano/cltplus?style=flat-square&label=licen%C3%A7a&color=1F4FD8" alt="Licença MIT" />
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
      alt="Interface do CLT+ exibindo a calculadora de salário líquido"
      width="800"
    />
  </picture>
</div>

<details>
<summary>Ver comparação dos temas claro e escuro</summary>

| Tema claro                                           | Tema escuro                                          |
| ---------------------------------------------------- | ---------------------------------------------------- |
| ![CLT+ no tema claro](docs/assets/preview-light.png) | ![CLT+ no tema escuro](docs/assets/preview-dark.png) |

</details>

## Ferramentas disponíveis

| Ferramenta                    | O que calcula                                                                                                                                                                                             | Acesso direto                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Salário líquido**           | Bruto, descontos e líquido com INSS progressivo e IRRF 2026 (dedução legal ou simplificada, isenção até R$ 5.000 e redução até R$ 7.350), ganhos extras, vale-transporte com teto de 6%, pensão e faltas. | [`/salario-liquido`](https://diaszano.github.io/cltplus/salario-liquido)       |
| **13º salário**               | 1ª e 2ª parcela com meses proporcionais, INSS e IRRF com tributação exclusiva na fonte.                                                                                                                   | [`/decimo-terceiro`](https://diaszano.github.io/cltplus/decimo-terceiro)       |
| **Valor das férias**          | Férias de 5 a 30 dias + 1/3, média de adicionais, venda de até 10 dias (abono), adiantamento do 13º e data limite de pagamento (art. 145 da CLT).                                                         | [`/ferias`](https://diaszano.github.io/cltplus/ferias)                         |
| **Salário no mês das férias** | Linha do tempo do que cai na conta antes e depois das férias: recibo de férias, adiantamento opcional e saldo de salário, com rateio do INSS entre as competências.                                       | [`/salario-mes-ferias`](https://diaszano.github.io/cltplus/salario-mes-ferias) |
| **Melhor data para férias**   | Divisões válidas em 1 a 3 períodos (arts. 134 e 135 da CLT) que juntam feriados e fins de semana para render mais dias de folga. Exporta os períodos para o calendário (`.ics`).                          | [`/melhor-data-ferias`](https://diaszano.github.io/cltplus/melhor-data-ferias) |
| **Hora extra**                | Horas extras 50% e 100%, noturnas com hora reduzida de 52m30s, reflexo no DSR e impacto no INSS e IRRF do mês.                                                                                            | [`/hora-extra`](https://diaszano.github.io/cltplus/hora-extra)                 |
| **Valor da hora**             | Hora bruta e líquida, dia, minuto, hora extra e hora noturna a partir do salário e da escala (5x2, 6x1, 12x36 ou personalizada).                                                                          | [`/valor-hora`](https://diaszano.github.io/cltplus/valor-hora)                 |
| **Rescisão**                  | Saldo de salário, aviso prévio proporcional (Lei 12.506/2011), férias + 1/3, 13º proporcional, impostos e FGTS para dispensa sem justa causa, pedido de demissão, justa causa e acordo.                   | [`/rescisao`](https://diaszano.github.io/cltplus/rescisao)                     |
| **Comparar propostas**        | Compara duas propostas CLT (líquido, benefícios e diferença mensal) ou calcula a equivalência anual entre CLT e PJ.                                                                                       | [`/comparar-propostas`](https://diaszano.github.io/cltplus/comparar-propostas) |

Também há um [**Guia da CLT e dos descontos**](https://diaszano.github.io/cltplus/guia), que explica cada rubrica do holerite e aponta as fontes oficiais.

## Destaques

- **Privacidade**: os cálculos rodam no aparelho, sem servidor, cadastro ou envio de dados. Em Configurações, ative “Simular sem salvar” para uma simulação temporária e use “Apagar meus dados deste aparelho” em aparelhos compartilhados. Lá também dá para escolher a paleta de cores.
- **Tabelas oficiais de 2026**: INSS e IRRF baseados na Portaria Interministerial MPS/MF nº 13/2026 e na Lei nº 15.270/2025, com a vigência exibida em cada resultado.
- **Feriados de 10 capitais**: a ferramenta de melhor data considera os feriados nacionais e os locais de Belo Horizonte, São Paulo, Rio de Janeiro, Brasília, Curitiba, Porto Alegre, Salvador, Recife, Fortaleza e Florianópolis.
- **Acessível e responsivo**: contraste WCAG 2.2 AA, tema claro/escuro automático com alternância manual e layout mobile-first.
- **Motor de cálculo isolado e testado**: regras trabalhistas em TypeScript puro (`src/lib/`), desacopladas da interface e validadas com `bun test`.

> [!NOTE]
>
> - Os valores exibidos são **estimativas educativas** e não substituem o cálculo oficial do RH ou da folha de pagamento.
> - A busca inclui municípios do IBGE. A cobertura local de feriados é parcial e varia conforme a cidade. Confira o calendário local antes de tomar decisões.

## Rodar localmente

### Pré-requisitos

- [Bun](https://bun.sh/) `1.4.5`
- [actionlint](https://github.com/rhysd/actionlint) e [ShellCheck](https://www.shellcheck.net/), para checar os workflows

As versões exatas estão em [`mise.toml`](mise.toml). Com o [mise](https://mise.jdx.dev/), instale tudo com `mise install`. O projeto não precisa de Node.js.

### Instalação e execução

O projeto é um site estático e **não exige arquivo `.env`** nem serviços externos.

```bash
git clone https://github.com/Diaszano/cltplus.git
cd cltplus
bun install
bun run dev
```

### Scripts disponíveis

| Comando                                   | Descrição                                                     |
| ----------------------------------------- | ------------------------------------------------------------- |
| `bun run dev`                             | Inicia o servidor de desenvolvimento Astro                    |
| `bun run build`                           | Gera o site estático em `dist/`                               |
| `bun run test`                            | Executa os testes unitários (`TZ=America/Sao_Paulo bun test`) |
| `bun run test:e2e`                        | Builda o site e roda os testes de navegador (Playwright)      |
| `bun run typecheck`                       | Executa `astro sync && tsc --noEmit`                          |
| `bun run lint` / `bun run lint:fix`       | Verifica ou corrige lint com ESLint                           |
| `bun run lint:actions`                    | Verifica os workflows do GitHub Actions com actionlint        |
| `bun run format:check` / `bun run format` | Verifica ou formata código com Prettier                       |
| `bun run check:branch`                    | Valida o nome da branch atual                                 |
| `bun run docker:up`                       | Builda a imagem e sobe o container (`docker compose`)         |
| `bun run docker:down`                     | Derruba o container                                           |
| `bun run docker:restart`                  | Reinicia o container sem buildar de novo                      |

## Docker

A imagem builda o site com Bun e serve os arquivos com nginx, com healthcheck em `/health`, gzip e cache longo para os assets com hash.

**A partir do código-fonte** (precisa do Docker com Compose):

```bash
bun run docker:up
```

O site fica em <http://localhost:8080/cltplus/>. Para parar, rode `bun run docker:down`.

**Usando a imagem publicada**: cada release publica a imagem no GitHub Container Registry com as tags `latest`, `<versão>` e `<major>.<minor>`.

```bash
docker run -d -p 8080:8080 ghcr.io/diaszano/cltplus:latest
```

## Documentação

| Guia                                              | O que tem                                                         |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| [Arquitetura](docs/pt-br/arquitetura.md)          | Camadas, mapa das ferramentas, tabelas por vigência e privacidade |
| [Regras de cálculo](docs/pt-br/calculos.md)       | Tabelas de 2026 e como cada calculadora chega ao resultado        |
| [Desenvolvimento](docs/pt-br/desenvolvimento.md)  | Ambiente, testes, convenções e como estender o projeto            |
| [Publicação e operação](docs/pt-br/publicacao.md) | GitHub Pages, releases, Docker e atualização das tabelas          |

Em resumo: as regras de cálculo ficam em TypeScript puro em `src/lib/`, sem dependência de DOM ou Astro, e os scripts de `src/scripts/` só ligam os formulários a elas. As tabelas de INSS e IRRF são versionadas por vigência em [`src/lib/tables/generated.json`](src/lib/tables/generated.json), e um workflow semanal abre um PR quando as fontes oficiais mudam.

```mermaid
flowchart LR
  Pages["Páginas Astro<br/>(src/pages)"] --> Scripts["Scripts de formulário<br/>(src/scripts)"]
  Scripts --> Lib["Módulos de cálculo<br/>(src/lib)"]
  Lib --> Tables["Tabelas por vigência<br/>(src/lib/tables)"]
  Lib --> Holidays["Calendário e feriados<br/>(src/lib/calendar)"]
```

<details>
<summary>Estrutura do projeto</summary>

```text
.
├── .github/workflows/       # CI, deploy (GitHub Pages), release + imagem Docker e fontes oficiais
├── docs/
│   ├── pt-br/ · en/         # Documentação do projeto
│   ├── assets/              # Capturas de tela da interface (claro e escuro)
│   ├── PRODUCT.md           # Contexto de produto (em inglês)
│   └── DESIGN.md            # Design system (em inglês)
├── public/                  # Ativos estáticos (favicon.svg, og-image.png)
├── scripts/                 # Validação de branch e consulta a fontes oficiais
├── src/
│   ├── components/          # Componentes Astro reutilizáveis
│   ├── layouts/             # Layout base com tema claro/escuro
│   ├── lib/                 # Motor de cálculo, tabelas e calendário
│   ├── pages/               # Rotas do site estático
│   ├── scripts/             # Interatividade dos formulários no cliente
│   └── styles/              # Tokens e estilos globais
├── tests/                   # Testes unitários em Bun
├── Dockerfile               # Build com Bun + nginx
├── nginx.conf               # Cache, gzip, headers e healthcheck
└── compose.yml              # Serviço local na porta 8080
```

</details>

### Conferindo fontes de feriados

O workflow **Conferir fontes oficiais de feriados** consulta semanalmente as leis cadastradas em `scripts/holiday-sources.json`, o calendário estadual do SIRC e o catálogo de municípios do IBGE, e abre um PR para revisão quando o conteúdo muda. O cadastro inclui leis estaduais e calendários publicados por prefeituras, universidades e tribunais. As relações judiciais não cobrem todos os municípios nem substituem a conferência das leis locais. A revisão precisa verificar as fontes e atualizar as regras e os testes quando necessário. A rotina preserva os registros anteriores se alguma consulta falhar. A criação de PRs usa o GitHub App de automação configurado no repositório.

Para consultar as fontes localmente, rode `bun scripts/check-holiday-sources.ts`. O parâmetro `--write` grava as assinaturas propostas para revisão. O catálogo de municípios pode ser atualizado com `bun scripts/update-municipalities.mjs`.

Para gerar um relatório da cobertura parcial por município e ano, rode `bun scripts/report-holiday-coverage.ts 2027`. O relatório indica as regras cadastradas, sem considerar a cobertura local completa.

## Contribuindo

1. Crie uma branch a partir da `main` no formato `<tipo>/<descricao-em-kebab-case>` (ex.: `feat/decimo-terceiro`, `fix/arredondamento-inss`). Commits diretos na `main` são bloqueados.
2. Siga [Conventional Commits](https://www.conventionalcommits.org/) nas mensagens de commit e no título do Pull Request.
3. O [Lefthook](lefthook.yml) instala os hooks no `bun install` e roda formatação, lint, commitlint, typecheck e testes.
4. Antes de abrir o PR, valide a suíte completa (mais detalhes em [Desenvolvimento](docs/pt-br/desenvolvimento.md)):

```bash
bun run format:check && bun run lint && bun run typecheck && bun run test && bun run build
```

## Licença

Distribuído sob a licença [MIT](LICENSE).

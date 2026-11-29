<div align="center">
  <img src="public/favicon.svg" alt="Logo do CLT+" width="72" />
  <h1>CLT+</h1>
  <p>
    Calculadoras CLT gratuitas e 100% no navegador — salário líquido, valor das férias, salário no mês das férias e melhor data para tirar folga, com tabelas oficiais de 2026.
  </p>
  <p>
    <a href="https://diaszano.github.io/cltplus"><strong>Acessar o site</strong></a> ·
    <a href="#ferramentas-disponíveis">Ferramentas</a> ·
    <a href="#rodar-localmente">Rodar localmente</a> ·
    <a href="#arquitetura-e-atualização-de-tabelas">Arquitetura</a> ·
    <a href="#contribuindo">Contribuindo</a>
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

| Ferramenta                    | O que calcula                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Acesso direto                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Salário líquido**           | Bruto → descontos → líquido a partir do salário base, ganhos extras (valor, % ou horas — incluindo hora extra 50%/100% na base 220h, adicional noturno com hora reduzida de 52m30s, prêmios sem INSS e verbas isentas) e descontos (vale-transporte com teto legal de 6% sobre o salário base, pensão alimentícia, faltas e outros). Aplica INSS progressivo e IRRF 2026 com escolha automática entre dedução legal e desconto simplificado, além da isenção até R$ 5.000 e redução parcial até R$ 7.350. | [`/salario-liquido`](https://diaszano.github.io/cltplus/salario-liquido)       |
| **Comparar propostas CLT**    | Compara salário líquido, benefícios e a diferença mensal entre duas propostas, com a opção de copiar os dados da proposta A para a B.                                                                                                                                                                                                                                                                                                                                                                     | [`/comparar-propostas`](https://diaszano.github.io/cltplus/comparar-propostas) |
| **Valor das férias**          | Férias (5 a 30 dias) + 1/3 constitucional, média de adicionais, venda de até 10 dias (abono pecuniário isento de INSS/IRRF e 1/3 do abono sujeito apenas ao IRRF conforme SC Cosit nº 209/2021), pensão alimentícia, opção de adiantar a 1ª parcela do 13º salário e data limite de pagamento (art. 145 da CLT).                                                                                                                                                                                          | [`/ferias`](https://diaszano.github.io/cltplus/ferias)                         |
| **Salário no mês das férias** | Linha do tempo de pagamentos do recibo de férias, adiantamento salarial opcional (vale) e saldo de salário dos dias trabalhados no mês e no mês seguinte (quando as férias cruzam a virada do mês), considerando o rateio do INSS na competência e descontos fixos.                                                                                                                                                                                                                                       | [`/salario-mes-ferias`](https://diaszano.github.io/cltplus/salario-mes-ferias) |
| **Melhor data para férias**   | Sugere divisões válidas (ou usa uma divisão travada por você) em 1 a 3 períodos respeitando os arts. 134 §1º e §3º e 135 da CLT (com período concessivo opcional pela data de admissão) para maximizar dias consecutivos de folga. Permite exportar os períodos escolhidos para o calendário em formato iCalendar (.ics).                                                                                                                                                                                 | [`/melhor-data-ferias`](https://diaszano.github.io/cltplus/melhor-data-ferias) |

## Destaques

- **Privacidade**. Os cálculos rodam no aparelho. Ative “Simular sem salvar” antes de preencher uma simulação temporária. Em um aparelho compartilhado, use “Apagar meus dados deste aparelho” para remover as simulações salvas.
- **Tabelas oficiais de 2026**: INSS e IRRF baseados na Portaria Interministerial MPS/MF nº 13/2026 e na Lei nº 15.270/2025, com vigência exibida em cada resultado.
- **Acessível e responsivo**: contraste WCAG 2.2 AA, tema claro/escuro automático (`prefers-color-scheme`) com alternância manual e layout mobile-first.
- **Motor de cálculo isolado e testado**: regras trabalhistas em TypeScript puro (`src/lib/`), desacopladas da interface e validadas com `bun test`.

> [!NOTE]
>
> - Os valores exibidos são **estimativas educativas** e não substituem o cálculo oficial do RH ou da folha de pagamento.
> - Os feriados municipais na ferramenta **Melhor data para férias** cobrem atualmente **Belo Horizonte (MG)**, além dos feriados nacionais.

## Rodar localmente

### Pré-requisitos

- [Bun](https://bun.sh/) `1.4.5`
- [Node.js](https://nodejs.org/) `26.13.1`

As versões exatas estão definidas em [`mise.toml`](mise.toml) — quem usa [mise](https://mise.jdx.dev/) pode instalar ambas com `mise install`.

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
| `bun run typecheck`                       | Executa `astro sync && tsc --noEmit`                          |
| `bun run lint` / `bun run lint:fix`       | Verifica ou corrige lint com ESLint                           |
| `bun run format:check` / `bun run format` | Verifica ou formata código com Prettier                       |
| `bun run check:branch`                    | Valida o nome da branch atual                                 |

## Arquitetura e atualização de tabelas

A lógica de cálculo fica isolada em módulos TypeScript puros dentro de `src/lib/`, sem dependência de DOM ou Astro. Os scripts de cliente (`src/scripts/`) apenas leem os formulários, acionam o motor de cálculo e atualizam a interface.

```mermaid
flowchart LR
  Pages["Páginas Astro<br/>(src/pages)"] --> Scripts["Scripts de formulário<br/>(src/scripts)"]
  Scripts --> Lib["Módulos de cálculo<br/>(src/lib)"]
  Lib --> Tables["Tabelas por vigência<br/>(src/lib/tables/generated.json)"]
  Lib --> Holidays["Calendário e feriados<br/>(src/lib/calendar/holidays.ts)"]
```

<details>
<summary>Estrutura do projeto</summary>

```text
.
├── .github/workflows/       # Pipelines de CI, deploy (GitHub Pages) e release
├── docs/
│   ├── assets/              # Capturas de tela da interface (claro e escuro)
│   └── superpowers/specs/   # Especificação de design do CLT+
├── public/                  # Ativos estáticos (favicon.svg, og-image.png)
├── scripts/                 # Validação de branch e consulta a fontes oficiais
├── src/
│   ├── components/          # Componentes Astro reutilizáveis
│   ├── layouts/             # Layout base com tema claro/escuro
│   ├── lib/
│   │   ├── calendar/        # Datas, feriados de BH/nacionais e melhores datas
│   │   └── tables/          # Tabelas de INSS e IRRF por vigência
│   ├── pages/               # Rotas do site estático
│   ├── scripts/             # Interatividade dos formulários no cliente
│   └── styles/              # Tokens e estilos globais
└── tests/                   # Testes unitários em Bun
```

</details>

### Atualizando tabelas de INSS/IRRF

O workflow **Consultar fontes oficiais da folha** roda semanalmente e também pode ser disparado pela aba Actions. Ele compara as tabelas oficiais com os registros vigentes. Se houver mudança compatível com o formato dos coletores, a rotina testa a proposta e abre ou atualiza o PR na branch `ci/update-payroll-tables`. Se faltar uma tabela, se houver mais de uma seção mensal ou se os dados vierem incompletos, a execução falha e as tabelas publicadas são preservadas. [Workflow](.github/workflows/payroll-sources.yml) · [Tabelas versionadas](src/lib/tables/generated.json)

Para conferir localmente, rode `bun scripts/check-payroll-sources.ts`. O parâmetro `--write` grava a proposta para revisão. Na primeira execução do workflow, a conta usada por Actions precisa de permissão para gravar conteúdo e abrir PRs. A Action usa o segredo opcional `PAYROLL_UPDATES_TOKEN` quando configurado. Com `GITHUB_TOKEN`, o repositório precisa permitir que Actions crie PRs.

O comando `bun scripts/check-payroll-sources.ts --article` confere os artigos 462 e 473 da CLT com uma cópia de referência. A rotina exibe os dois textos quando detecta mudança. Depois de revisar o guia, atualize o texto de referência correspondente. [Textos de referência](scripts/clt-articles.json)

Para mais detalhes de produto e decisões de arquitetura, consulte [`docs/superpowers/specs/2026-11-26-cltplus-design.md`](docs/superpowers/specs/2026-11-26-cltplus-design.md).

## Roadmap (Em breve)

Itens planejados para próximas versões:

- Calculadora de 13º salário
- Calculadora de rescisão
- Calculadora dedicada de hora extra
- Expansão opcional de feriados municipais além de Belo Horizonte

## Contribuindo

1. Crie uma branch a partir da `main` seguindo `<tipo>/<descricao-em-kebab-case>` (ex.: `feat/decimo-terceiro`, `fix/arredondamento-inss`). Commits diretos na `main` são bloqueados.
2. Siga [Conventional Commits](https://www.conventionalcommits.org/) nas mensagens de commit e no título do Pull Request.
3. O [Lefthook](lefthook.yml) instala os hooks automaticamente no `bun install` (`prepare`), executando formatação, lint, commitlint, typecheck e testes.
4. Antes de abrir o PR, valide toda a suíte localmente:

```bash
bun run format:check && bun run lint && bun run typecheck && bun test && bun run build
```

## Licença

Distribuído sob a licença [MIT](LICENSE).

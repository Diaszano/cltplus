# Arquitetura

[English version](../en/architecture.md) · [Índice](../README.md)

O CLT+ é um site estático feito com [Astro](https://astro.build/). Não há servidor nem banco de dados: o HTML é gerado no build e todos os cálculos rodam no navegador de quem usa.

## Camadas

```mermaid
flowchart LR
  Pages["Páginas Astro<br/>src/pages"] --> Components["Componentes<br/>src/components"]
  Pages --> Scripts["Scripts de cliente<br/>src/scripts"]
  Scripts --> Lib["Motor de cálculo<br/>src/lib"]
  Scripts --> Storage["localStorage /<br/>sessionStorage"]
  Lib --> Tables["Tabelas por vigência<br/>src/lib/tables"]
  Lib --> Calendar["Calendário e feriados<br/>src/lib/calendar"]
```

| Camada            | Responsabilidade                                                                                             | Pode depender de       |
| ----------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------- |
| `src/pages/`      | Uma página por ferramenta. Monta o formulário e o demonstrativo com componentes.                             | componentes, scripts   |
| `src/components/` | Peças de interface reutilizáveis (`Field`, `ItemList`, `ResultCard`, `MiniCalendar`…).                       | outros componentes     |
| `src/scripts/`    | Lê o formulário, valida, chama o motor de cálculo e atualiza a tela. Também salva as simulações no aparelho. | `src/lib`, DOM         |
| `src/lib/`        | Regras trabalhistas e tributárias em TypeScript puro.                                                        | nada além de `src/lib` |

A regra principal: **`src/lib` não conhece DOM nem Astro.** Isso mantém o cálculo testável com `bun test` e reaproveitável entre ferramentas. Por exemplo, a comparação CLT × PJ reutiliza o cálculo de salário líquido, férias e 13º.

## Mapa das ferramentas

| Rota                  | Script de cliente                           | Módulo de cálculo                           |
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

O registro das ferramentas (nome, rota, ícone e grupo na home) fica em `src/lib/tools.ts`.

Peças compartilhadas:

- `src/lib/inss.ts` e `src/lib/irrf.ts`: impostos usados por todas as calculadoras.
- `src/lib/money.ts`: arredondamento em centavos (`round2`) e formatação/leitura de valores em reais.
- `src/lib/validation.ts`: validação dos formulários, com mensagens em português.
- `src/scripts/form.ts`: utilitários de formulário (erros por campo, listas dinâmicas, cartões de resultado).

## Tabelas por vigência

As tabelas oficiais ficam em `src/lib/tables/generated.json`. Cada regra tem `from`, `through` (opcional) e `source`, o link da fonte oficial.

- O **INSS** é escolhido pela **competência** (o mês trabalhado).
- O **IRRF** é escolhido pela **data de pagamento**, porque o imposto segue o regime de caixa.

Por isso, as calculadoras pedem "Competência" e "Data de pagamento" (componente `TaxPeriodFields`). Quando não existe regra para o período, o motor usa a tabela mais recente de `src/lib/tables/2026.ts` e a página mostra o aviso de tabela estimada (`TableNote`). Essa estimativa só vale para períodos posteriores à regra oficial mais nova (`canEstimate` em `src/lib/tables/index.ts`): o resultado aparece com a nota "valores estimados com as tabelas de AAAA". Um período anterior à primeira regra oficial nunca é estimado com tabelas mais novas, e a calculadora não mostra resultado.

O workflow descrito em [Publicação e operação](publicacao.md#atualização-automática-das-tabelas) mantém o `generated.json` em dia.

## Privacidade e dados no aparelho

Nada é enviado para servidor. Os formulários podem ser salvos no próprio navegador (`src/scripts/persist.ts`):

| Chave / mecanismo             | O que guarda                                                                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `localStorage` por ferramenta | Os campos preenchidos de cada calculadora, para continuar de onde parou.                           |
| `cltplus:profile:v1`          | Um perfil compartilhado entre as calculadoras: salário, dependentes, escala, admissão, cidade etc. |
| `cltplus:temporary` (sessão)  | Liga o modo “Simular sem salvar”. Enquanto ativo, nada é lido nem gravado no `localStorage`.       |

A página `/configuracoes` reúne a paleta de cores e a privacidade (`PrivacySettings`): o interruptor “Simular sem salvar” e o botão “Apagar meus dados deste aparelho”, que remove tudo o que foi salvo. Quando a simulação é temporária, um aviso no cabeçalho de todas as páginas leva a essa tela. A paleta escolhida fica em `localStorage` (`theme`) e vale para todo o site.

Cada página traz uma **Content-Security-Policy** numa tag `<meta>`, gerada pelo Astro (`security.csp` em `astro.config.mjs`). Ela só permite scripts e estilos do próprio site cujo hash bate com o build, então nenhum script de terceiros consegue rodar nem enviar dados para fora. Os dois scripts inline do tema, em `src/layouts/Base.astro`, têm o hash calculado a partir do próprio texto: se você editar um deles, o hash acompanha sozinho.

## Testes

Os testes ficam em `tests/`, um arquivo por módulo. Eles cobrem o motor de cálculo, a validação, o calendário, a persistência e os scripts de manutenção. Rode com `bun run test`, que fixa o fuso em `America/Sao_Paulo`: várias regras dependem da data local.

Os testes de navegador ficam em `tests/e2e/` e rodam com `bun run test:e2e`, usando a biblioteca do Playwright dentro do `bun test` (sem Node). Eles buildam o site, servem o `dist/` em `/cltplus` e conferem que cada página abre sem erro de JavaScript, mostra um resultado calculado e recalcula ao mudar o salário. Na primeira vez, instale o navegador com `bunx playwright install chromium`.

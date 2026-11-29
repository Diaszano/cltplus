# Plano de implementação — Comparar CLT e PJ

> Para executar as tarefas, usar o fluxo Superpowers de desenvolvimento com agentes ou de execução de planos. Os itens abaixo são critérios verificáveis.

**Objetivo.** Ajudar quem negocia uma proposta a comparar dois valores conhecidos ou descobrir o menor valor mensal que atinge o pacote anual desejado, nos dois sentidos.

**Arquitetura.** Ampliar a página de propostas com funções TypeScript puras para o cálculo anual. Comparação direta e equivalência usarão a mesma função de avaliação. A base de trabalho é a versão de `comparar-propostas` do PR 27.

**Tecnologia.** Astro, TypeScript e Bun. Cálculo no navegador e persistência pelos controles de privacidade do projeto.

## Premissas propostas para a primeira versão

Simular um ano completo, com remuneração constante e as tabelas do ano de referência. Exibir três linhas distintas para dinheiro disponível, benefícios e FGTS. O critério inicial de equivalência será dinheiro disponível mais benefícios. Permitir incluir FGTS explicitamente. Mostrar diferença anual e média por mês civil, além do valor por mês faturado.

Para PJ, pedir a alíquota efetiva sobre faturamento, os custos anuais ou mensais e os tributos pessoais sobre pró-labore. Explicar quais valores entram em cada campo. O pró-labore bruto transferido da empresa para o titular é uma transferência interna nessa comparação consolidada. A primeira versão estima o resultado com os valores informados. Calcular automaticamente o Simples Nacional exigiria enquadramento, receita acumulada, anexo e, quando aplicável, fator R. Essa ampliação depende de uma decisão de produto.

## 1. Calcular o pacote anual CLT

- [x] Em `tests/clt-pj.test.ts`, escrever casos para 12 meses de vínculo, 30 dias de férias, 13º integral, benefícios pagos por 11 ou 12 meses e FGTS opcional. Rodar `bun test tests/clt-pj.test.ts` e confirmar a falha inicial.
- [x] Criar `src/lib/clt-pj.ts`. Reutilizar `net-salary.ts`, `vacation.ts`, `thirteenth.ts` e as regras de vigência. No modelo simplificado com um mês inteiro de férias, somar 11 folhas normais, um recibo de férias com o terço e o 13º líquido. Discriminar descontos recorrentes e sua frequência para evitar omissão ou duplicação.
- [x] Registrar a base legal e a vigência das parcelas do FGTS antes de habilitar sua inclusão. Conferir o detalhamento e bloquear o resultado quando faltar tabela necessária. Reexecutar os testes.

## 2. Calcular quanto sobra como PJ

- [x] Testar meses faturados entre 1 e 12, alíquota efetiva válida, custos fixos em meses sem faturamento, benefícios contratuais e saldo negativo.
- [x] Calcular receita anual como valor da nota mensal × meses faturados. Deduzir imposto efetivo sobre receita, despesas da empresa e encargos pessoais informados uma única vez. Apresentar os benefícios pagos pelo contratante separadamente. Os custos mensais recorrentes serão cobrados por 12 meses, com a premissa visível.
- [x] Conferir um exemplo de referência. R$ 10.000 por 11 meses, imposto efetivo de 10% e custo fixo mensal de R$ 500 resultam em R$ 93.000 anuais disponíveis, considerando zero nos demais campos.

## 3. Encontrar equivalência nos dois sentidos

- [x] Implementar em `src/lib/clt-pj.ts` a busca do menor faturamento mensal PJ ou salário bruto mensal CLT que alcance o total anual selecionado. Manter os demais campos fixos e mostrar as premissas no resultado.
- [x] Para PJ, inverter a fórmula linear e conferir o candidato em centavos no cálculo direto. Para CLT, obter um limite superior do pacote em cada intervalo considerando todas as faixas tributárias que o atravessam. Descartar intervalos apenas quando esse limite fica abaixo do alvo e testar os centavos restantes em ordem crescente. Aplicar o teto de R$ 1 milhão por mês e exibir uma mensagem quando o alvo ficar fora da faixa.
- [x] Testar alvo já atingido, empates, virada de faixa, centavos, inclusão de FGTS e períodos indisponíveis. No exemplo PJ acima, um alvo anual de R$ 93.000 deve devolver R$ 10.000 por mês faturado. Recalcular com um centavo a menos e verificar que o alvo deixa de ser atingido.

## 4. Integrar os fluxos e verificar no navegador

- [x] Em `src/pages/comparar-propostas.astro` e `src/scripts/offers.ts`, acrescentar “CLT × PJ” ao comparador existente. Oferecer “Comparar duas propostas”, “Quanto cobrar como PJ?” e “Qual salário CLT equivale?”. No modo inverso, pedir apenas o valor conhecido e as premissas da outra proposta.
- [x] Mostrar o valor equivalente em destaque, seguido da memória de cálculo anual, do líquido médio mensal e da diferença. Identificar o critério utilizado e os meses faturados junto ao resultado.
- [x] Usar os controles de `src/scripts/persist.ts`, manter compatibilidade com as propostas CLT já salvas e testar os três fluxos com teclado, tela de celular, modo temporário, recarga e exclusão dos dados.
- [x] Executar `bun run format:check`, `bun run lint`, `bun run typecheck`, `bun test` e `bun run build`. Reintroduzir os valores equivalentes na comparação direta e conferir o resultado mostrado ao usuário.

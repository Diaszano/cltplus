# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Trabalhadores brasileiros sob regime CLT (e pessoas em negociação de proposta ou saída) que precisam conferir ou simular quanto vão receber ou pagar em eventos da carteira assinada — salário mensal, 13º salário, férias, melhor janela de férias com feriados, horas extras e rescisão — direto no celular ou no computador, sem planilhas ou cadastros.

## Product Purpose

Traduzir as regras da CLT e as tabelas progressivas vigentes (INSS e IRRF de 2026) em calculadoras instantâneas, legíveis e transparentes, onde cada desconto e provento aparece discriminado linha a linha.

## Positioning

Diferente de portais de cálculo cheios de anúncios, pop-ups e captura de e-mail, o CLT+ executa 100% dos cálculos localmente no navegador do usuário, sem servidor, sem cadastro e sem envio de dados financeiros.

## Operating Context

Uso rápido e pontual no navegador (desktop ou celular), muitas vezes com o holerite, proposta salarial ou calendário do RH ao lado. Precisa funcionar offline-friendly após carregamento, com entrada numérica brasileira (`R$ 4.500,00`, vírgula decimal) e resultados imediatos em tempo real.

## Capabilities and Constraints

- 9 ferramentas estáticas em Astro + TypeScript client-side:
  1. Salário líquido (`salario-liquido`)
  2. 13º salário (`decimo-terceiro`)
  3. Valor das férias (`ferias`)
  4. Salário no mês das férias (`salario-mes-ferias`)
  5. Melhor data para férias (`melhor-data-ferias`) — com seleção de cidade (feriados municipais/estaduais + opção "Apenas nacionais", mantendo Belo Horizonte suportada)
  6. Hora extra (`hora-extra`)
  7. Valor da hora trabalhada (`valor-hora`)
  8. Rescisão (`rescisao`)
  9. Comparar propostas CLT (`comparar-propostas`)
- Base de cálculo: tabelas de 2026 (`src/lib/tables/2026.ts`), divisor padrão 220h/mês.
- Toda a lógica matemática (`src/lib/*`) e textos factuais devem ser preservados integralmente.
- Deploy estático com `base: '/cltplus'`.

## Brand Commitments

- **Nome**: `CLT+` (preservar).
- **Tema**: Paleta oficial **Catppuccin** com os 4 sabores disponíveis (`Latte`, `Frappé`, `Macchiato`, `Mocha`), sendo **Latte** o padrão claro e **Macchiato** o padrão escuro.
- **Cor principal**: **Azul** (`Blue` da paleta Catppuccin) como cor primária da marca.
- **Privacidade**: Declaração explícita e verdadeira de que tudo é calculado no aparelho do usuário e nada é enviado para lugar nenhum.

## Evidence on Hand

- Páginas das ferramentas em `src/pages/*.astro` e testes unitários em `tests/`.
- Tabelas e regras fiscais implementadas em `src/lib/`.
- Protótipo visual conectado no Penpot (`CLT+ · UI & Design System`).

## Product Principles

1. **Clareza de demonstrativo**: Números tabulares alinhados, discriminação honesta de cada parcela e destaque imediato para o valor líquido ou ganho real de dias.
2. **Privacidade verificável**: Zero cadastro, zero rastreamento, zero envio de salário para servidores.
3. **Velocidade de uso real**: Resultado atualizado enquanto o usuário digita, sem botão "Calcular" obrigatório e sem barreiras no mobile.
4. **Rigor trabalhista sem juridiquês**: Explicar regras (art. 134, 135, 457, divisor 220h) em linguagem direta junto ao campo onde importam.

## Accessibility & Inclusion

- Conformidade WCAG AA (contraste >= 4.5:1 para texto normal, >= 3:1 para texto grande).
- Navegação completa por teclado (incluindo skip-link), `aria-live="polite"` para resultados dinâmicos, `prefers-reduced-motion` respeitado e alvos de toque >= 44×44px no mobile.

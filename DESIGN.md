---
name: CLT+
description: Calculadoras da CLT em papel quente e tinta pinho, com a precisão de um holerite impresso.
colors:
  pine-ink: '#14533c'
  pine-deep: '#0d3b2a'
  eucalyptus-wash: '#e3efe9'
  terracotta: '#b84a27'
  uncoated-paper: '#f6f3ec'
  linen: '#ede8dc'
  cotton-sheet: '#fffdf9'
  carbon-ink: '#171614'
  warm-graphite: '#59544c'
  hairline: '#dcd4c6'
  hairline-strong: '#b2a898'
  segment-tray: '#e8e2d5'
  crimson-ink: '#a62626'
  parchment: '#f3ebdc'
  ochre-rule: '#b8862d'
  ochre-text: '#5a3f10'
  night-paper: '#151411'
  night-linen: '#1b1a16'
  night-sheet: '#1f1d19'
  night-field: '#141310'
  night-ink: '#f1ede4'
  night-graphite: '#b4ac9f'
  night-hairline: '#37342d'
  night-hairline-strong: '#5e584d'
  sage: '#86cfa8'
  sage-strong: '#a9e0c3'
  sage-wash: '#1f2f27'
  night-terracotta: '#e58a66'
typography:
  display:
    fontFamily: 'Newsreader Variable, Newsreader, Georgia, serif'
    fontSize: 'clamp(34px, 5.5vw, 58px)'
    fontWeight: 500
    lineHeight: 1.06
    letterSpacing: '-0.025em'
  headline:
    fontFamily: 'Newsreader Variable, Newsreader, Georgia, serif'
    fontSize: 'clamp(28px, 4vw, 42px)'
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: '-0.02em'
  title:
    fontFamily: 'Newsreader Variable, Newsreader, Georgia, serif'
    fontSize: '24px'
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: '-0.015em'
  value:
    fontFamily: 'Newsreader Variable, Newsreader, Georgia, serif'
    fontSize: 'clamp(36px, 4vw, 46px)'
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: '-0.025em'
    fontFeature: 'lining-nums tabular-nums'
  body:
    fontFamily: 'IBM Plex Sans, system-ui, sans-serif'
    fontSize: '15.5px'
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: 'IBM Plex Sans, system-ui, sans-serif'
    fontSize: '13.5px'
    fontWeight: 600
    lineHeight: 1.5
  ledger:
    fontFamily: 'IBM Plex Mono, ui-monospace, monospace'
    fontSize: '14px'
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sheet: '6px'
  control: '6px'
  tag: '4px'
  pill: '999px'
spacing:
  xs: '6px'
  sm: '10px'
  md: '16px'
  lg: '20px'
  xl: '32px'
components:
  button-primary:
    backgroundColor: '{colors.pine-ink}'
    textColor: '{colors.cotton-sheet}'
    rounded: '{rounded.control}'
    padding: '12px 16px'
  button-primary-hover:
    backgroundColor: '{colors.pine-deep}'
  button-soft:
    backgroundColor: 'transparent'
    textColor: '{colors.carbon-ink}'
    rounded: '{rounded.control}'
    padding: '9px 14px'
  chip:
    backgroundColor: '{colors.linen}'
    textColor: '{colors.carbon-ink}'
    rounded: '{rounded.tag}'
    height: '30px'
    padding: '0 10px'
  input:
    backgroundColor: '{colors.cotton-sheet}'
    textColor: '{colors.carbon-ink}'
    rounded: '{rounded.control}'
    height: '44px'
    padding: '0 12px'
  card:
    backgroundColor: '{colors.cotton-sheet}'
    textColor: '{colors.carbon-ink}'
    rounded: '{rounded.sheet}'
    padding: '20px'
---

# Design System: CLT+

## Overview

**Creative North Star: "O Holerite Impresso"**

CLT+ é uma ferramenta de contas: a pessoa chega com uma dúvida de dinheiro e sai com um número. O sistema se comporta como um holerite bem impresso — papel quente sem brilho, tinta verde-pinho, filetes finos e números alinhados. Nada pede atenção além do valor que importa. O tom é sóbrio e preciso, com um único gesto de autoria: o itálico em serifa no título da página inicial.

A densidade é média e a hierarquia vem de tipografia e filetes, não de caixas coloridas. A mesma estrutura serve ao tema claro (papel e tinta) e ao escuro (papel de noite, tinta de sálvia): os papéis trocam, a lógica de camadas continua.

**Key Characteristics:**

- Papel quente, nunca branco puro nem cinza-azulado.
- Três vozes tipográficas com papéis fixos: serifa para títulos e valores, sem serifa para interface, monoespaçada só para a coluna de valores do demonstrativo.
- Um acento de ação (pinho no claro, sálvia no escuro) e um acento de marca (terracota) usado só no `+` do logo e em feriados.
- Cantos de 6px, filetes de 1px, ações secundárias com borda tracejada.

## Colors

Paleta quente e contida: papel, tinta, um verde-pinho de ação e uma pitada de terracota.

### Primary

- **Tinta Pinho** (#14533c): botões primários, valor líquido, link e item ativo da navegação, foco, interruptores ligados. No escuro vira **Sálvia** (#86cfa8).
- **Pinho Profundo** (#0d3b2a): hover do botão primário e texto sobre lavagem verde. No escuro, **Sálvia Forte** (#a9e0c3).

### Secondary

- **Terracota** (#b84a27): o `+` do logo e dias de feriado no calendário. No escuro, **Terracota Noturno** (#e58a66).

### Neutral

- **Papel Fosco** (#f6f3ec): fundo da página. No escuro, **Papel Noturno** (#151411).
- **Linho** (#ede8dc): fundo secundário, chips, hover de linhas. No escuro, #1b1a16.
- **Folha de Algodão** (#fffdf9): cartões e campos. No escuro, **Folha Noturna** (#1f1d19) para cartões e #141310 para campos.
- **Tinta Carbono** (#171614): texto principal. No escuro, **Tinta Noturna** (#f1ede4).
- **Grafite Quente** (#59544c): texto secundário e dicas. No escuro, #b4ac9f.
- **Filete** (#dcd4c6) e **Filete Forte** (#b2a898): bordas de cartões e de campos. No escuro, #37342d e #5e584d.
- **Bandeja** (#e8e2d5): fundo dos controles segmentados.
- **Vermelho Tinta** (#a62626): erros de campo. **Pergaminho** (#f3ebdc), **Ocre** (#b8862d) e **Texto Ocre** (#5a3f10): aviso de "valores estimados".

### Named Rules

**The One Ink Rule.** Só um verde de ação por tema. Valor líquido, botão e foco compartilham o mesmo pinho (claro) ou sálvia (escuro); azul e verde nunca convivem.
**The Warm Paper Rule.** Nenhum neutro é frio. Branco puro e cinza-azulado ficam de fora, nos dois temas.

## Typography

**Display Font:** Newsreader Variable (com Georgia, serif)
**Body Font:** IBM Plex Sans (com system-ui, sans-serif)
**Label/Mono Font:** IBM Plex Mono, apenas para a coluna de valores do demonstrativo

**Character:** Uma serifa editorial de leitura longa para dar peso humano a títulos e ao valor principal, uma sem serifa técnica e neutra para a interface, e uma monoespaçada reservada ao que é coluna de números.

### Hierarchy

- **Display** (500, clamp(34px, 5.5vw, 58px), 1.06): título da página inicial; `em` em itálico 400 na cor primária.
- **Headline** (500, clamp(28px, 4vw, 42px), 1.1): título de cada calculadora.
- **Title** (500, 24px, 1.2): nome de cada ferramenta na lista da home.
- **Value** (600, clamp(36px, 4vw, 46px), 1.05, números lining e tabulares): o resultado principal e totais.
- **Body** (400, 15.5px, 1.55): texto e dicas; subtítulos limitados a 60ch.
- **Label** (600, 13.5px): rótulos de campos e títulos de grupos.
- **Ledger** (400, 14px, mono): valores do demonstrativo, alinhados à direita.

### Named Rules

**The Three Voices Rule.** Serifa fala de título e valor, sem serifa fala de interface, mono só alinha números. Rótulos, chips, badges e rodapé nunca usam mono.
**The Tabular Rule.** Todo número de dinheiro usa `tabular-nums`; o valor principal usa também lining nums.

## Layout

Coluna única centrada, até 1120px; em telas de 768px a 1023px o conteúdo fica em 680px. A partir de 1024px as calculadoras viram duas colunas (formulário de 450px + resultado) e a coluna do resultado fica fixa ao rolar (`top: 24px`); abaixo disso o resultado entra numa barra fixa inferior com "Ver detalhes". Ritmo de espaçamento em múltiplos de 2 e 4 (6, 10, 14, 16, 20, 32px). A navegação principal aparece a partir de 768px; no celular só o logo, "Grátis · sem cadastro" e o botão de tema.

## Elevation & Depth

Híbrido quase plano. No tema claro, cartões têm uma sombra ambiente mínima (`0 1px 2px rgb(23 22 20 / 0.04), 0 6px 20px -12px rgb(23 22 20 / 0.08)`) só para descolar do papel; no escuro ela vira uma linha de 1px (`0 1px 0 rgb(0 0 0 / 0.35)`) e a profundidade vem de camadas tonais: papel, folha e campo em três tons. Só a barra de resultado fixa no celular tem sombra para cima.

### Named Rules

**The Tonal Layer Rule.** No escuro, profundidade é tom, não sombra: página, cartão e campo têm três valores distintos, e o campo é sempre o mais escuro, como um recuo.

## Shapes

Cantos de 6px em cartões, controles e campos; 4px em chips, badges, avisos e células do calendário; 999px só nos interruptores. Bordas de 1px em tudo; ações secundárias ("Adicionar ganho") usam borda tracejada que vira sólida no hover. O resultado e o demonstrativo se separam por filetes (tracejados entre linhas, sólido de 1.5px no total), nunca por caixas aninhadas.

## Components

### Buttons

- **Shape:** cantos de 6px (6px), padding 12px 16px.
- **Primary:** fundo Tinta Pinho, texto Folha de Algodão, 14.5px/600; usado uma vez por tela ("Ver como fica meu salário no mês").
- **Hover / Focus:** escurece para Pinho Profundo em 150ms; foco com contorno de 2px na cor primária a 2px de distância.
- **Soft (secundário):** transparente, borda tracejada 1px em Filete Forte, texto carbono; no hover borda sólida pinho e fundo lavagem eucalipto.

### Chips

- **Style:** fundo Linho, borda Filete, 4px de raio, 30px de altura, prefixo `+` na mesma fonte do texto.
- **State:** hover troca borda, texto e prefixo para a cor primária com fundo de lavagem.

### Cards / Containers

- **Corner Style:** 6px
- **Background:** Folha de Algodão (Folha Noturna no escuro)
- **Shadow Strategy:** ver Elevation & Depth
- **Border:** 1px Filete
- **Internal Padding:** 20px

### Inputs / Fields

- **Style:** 44px de altura, borda 1px Filete Forte, fundo Folha (campo mais escuro no tema escuro), prefixo/sufixo em grafite.
- **Focus:** borda pinho com halo de 3px a 18–28% de opacidade.
- **Error / Disabled:** erro com borda de 1.5px em Vermelho Tinta e mensagem abaixo; desabilitado usa fundo Bandeja.

### Navigation

Texto de 14.5px em grafite; página atual em carbono, peso 600 e sublinhado interno de 2px em pinho. Aparece a partir de 768px. O logo é tipográfico: "CLT" em serifa 600 e `+` em terracota.

### Lista de Ferramentas (signature)

Na home, as ferramentas são linhas separadas por filetes, não cartões: título em serifa 24px, descrição em grafite e uma seta que desliza 3px no hover, com fundo Linho.

### Demonstrativo (signature)

O cartão de resultado: valor em serifa grande, depois linhas de rótulo e valor mono alinhado à direita, separadas por filetes tracejados, com total fechado por um filete sólido de 1.5px.

## Do's and Don'ts

### Do:

- **Do** usar uma só cor de ação por tema: Tinta Pinho (#14533c) no claro, Sálvia (#86cfa8) no escuro.
- **Do** usar serifa para títulos e valores, sem serifa para interface e mono apenas na coluna de valores do demonstrativo.
- **Do** manter neutros quentes nos dois temas e três tons de camada no escuro (página, cartão, campo).
- **Do** usar cantos de 6px, filetes de 1px e borda tracejada para ações secundárias.
- **Do** manter números de dinheiro com `tabular-nums`.

### Don't:

- **Don't** usar um selo ou etiqueta acima de títulos, nem numerar listas de ferramentas.
- **Don't** usar barra colorida em um lado só de cartões ou avisos; use borda completa e fundo suave.
- **Don't** usar mono como fantasia "técnica" em rótulos, chips, badges ou rodapé.
- **Don't** misturar azul e verde, nem usar branco puro ou cinza-azulado como neutro.
- **Don't** repetir cartões iguais com ícone, título e texto como estrutura da página.

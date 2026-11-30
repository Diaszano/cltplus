# Design System — CLT+

## Visual Direction

**Contracheque & Caderneta CTPS** sobre a paleta oficial **Catppuccin** (4 sabores: **Latte** como padrão claro, **Macchiato** como padrão escuro, além de **Frappé** e **Mocha**).

## Typography

- **UI & Display**: `Inter Variable` (`@fontsource-variable/inter`)
- **Rótulos técnicos, metadados & vigência**: `Inter Variable` com hierarquia de peso e tamanho
- **Números financeiros**: `font-variant-numeric: tabular-nums` em todos os valores de entrada, tabelas e resultados.

## Color Tokens (Catppuccin)

| Token                       | Latte (Padrão Claro) | Frappé    | Macchiato (Padrão Escuro) | Mocha     |
| --------------------------- | -------------------- | --------- | ------------------------- | --------- |
| `--color-bg` (Base)         | `#eff1f5`            | `#303446` | `#24273a`                 | `#1e1e2e` |
| `--color-surface` (Card)    | `#ccd0da`            | `#414559` | `#363a4f`                 | `#313244` |
| `--color-surface-alt`       | `#bcc0cc`            | `#51576d` | `#494d64`                 | `#45475a` |
| `--color-text` (Text)       | `#4c4f69`            | `#c6d0f5` | `#cad3f5`                 | `#cdd6f4` |
| `--color-muted` (Subtext)   | `#5c5f77`            | `#a5adce` | `#a5adcb`                 | `#a6adc8` |
| `--color-border` (Surface0) | `#ccd0da`            | `#414559` | `#363a4f`                 | `#313244` |
| `--color-primary` (Blue)    | `#1e66f5`            | `#8caaee` | `#8aadf4`                 | `#89b4fa` |
| `--color-positive` (Green)  | `#2d7a22`            | `#a6d189` | `#a6da95`                 | `#a6e3a1` |
| `--color-negative` (Red)    | `#d20f39`            | `#e78284` | `#ed8796`                 | `#f38ba8` |
| `--color-holiday` (Peach)   | `#fe640b`            | `#ef9f76` | `#f5a97f`                 | `#fab387` |

## Layout & Components

- **Header**: Monograma vetorial `CLT+`, navegação desktop direta com sublinhado ativo, barra horizontal rolável dedicada em `< 768px` (`.mobile-nav`) e seletor `#theme-select` com modo Sistema e seleção entre Latte, Frappé, Macchiato e Mocha.
- **Home**: Título “Calculadoras CLT”, `Salário líquido` em destaque com demonstrativo calculado de bruto, INSS, IRRF e líquido ao lado de catálogo agrupado por jornada (`Salário e adicionais`, `Férias e calendário`, `Saída da empresa`).
- **Calculadoras**: Grid `460px 1fr` no desktop, formulário à esquerda com chips unificados de adição rápida (`ItemList`), demonstrativo à direita (`ResultCard`) e barra sticky no mobile.
- **Acessibilidade**: Skip-link (`#main`), alvos de toque `>= 44px` em controles principais e respeito integral a `prefers-reduced-motion`.

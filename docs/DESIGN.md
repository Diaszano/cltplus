# Design System — CLT+

## Visual Direction

**Payslip & CTPS work booklet** on the official **Catppuccin** palette (4 flavors: **Latte** as the light default, **Macchiato** as the dark default, plus **Frappé** and **Mocha**).

## Typography

- **UI & Display**: `Instrument Sans Variable` (`@fontsource-variable/instrument-sans`), weights 400 to 600.
- **Figures & metadata**: `IBM Plex Mono` (`@fontsource/ibm-plex-mono`, 400 and 500), the way a printed payslip sets its numbers. Used on every result, input value and the home statement, always with `font-variant-numeric: tabular-nums`.
- **Signature**: dotted leaders between a label and its value on every statement row (home and results).

## Icons

- **Set**: [Rune Icons](https://runeicons.com) in the `normal` (outline) style, through `runeicons-astro` (Apache 2.0, no attribution required). `src/components/Icon.astro` is the only place that knows the Rune ids: pages keep using `<Icon name="…" />` with the names from `IconName` in `src/lib/tools.ts`.
- **Color**: icons follow `currentColor`, so they take the text role of their parent.
- **Native controls**: the disclosure chevron, the date-picker calendar and the `<select>` arrow are drawn with Rune Icons too (CSS masks and backgrounds in `global.css`). Firefox does not expose its date icon to CSS, so the Rune calendar is laid over it and clicks pass through to the native button.
- **GitHub mark**: comes from `runeicons-brands` (CC0 artwork, GitHub's trademark guidelines apply). It is drawn black on Latte and white on the dark flavors, which GitHub's guidelines allow.

## Color Tokens (Catppuccin)

| Token                       | Latte (Light default) | Frappé    | Macchiato (Dark default) | Mocha     |
| --------------------------- | --------------------- | --------- | ------------------------ | --------- |
| `--color-bg` (Base)         | `#eff1f5`             | `#303446` | `#24273a`                | `#1e1e2e` |
| `--color-surface` (Chips)   | `#ccd0da`             | `#414559` | `#363a4f`                | `#313244` |
| `--color-paper` (Statement) | `#e6e9ef` (Mantle)    | `#292c3c` | `#1e2030`                | `#181825` |
| `--color-surface-alt`       | `#bcc0cc`             | `#51576d` | `#494d64`                | `#45475a` |
| `--color-text` (Text)       | `#4c4f69`             | `#c6d0f5` | `#cad3f5`                | `#cdd6f4` |
| `--color-muted` (Subtext)   | `#5c5f77`             | `#a5adce` | `#a5adcb`                | `#a6adc8` |
| `--color-border` (Surface0) | `#ccd0da`             | `#414559` | `#363a4f`                | `#313244` |
| `--color-primary` (Blue)    | `#1e66f5`             | `#8caaee` | `#8aadf4`                | `#89b4fa` |
| `--color-positive` (Green)  | `#276b1d`*            | `#a6d189` | `#a6da95`                | `#a6e3a1` |
| `--color-negative` (Red)    | `#d20f39`             | `#e78284` | `#ed8796`                | `#f38ba8` |
| `--color-holiday` (Peach)   | `#fe640b`             | `#ef9f76` | `#f5a97f`                | `#fab387` |

## Layout & Components

- **Header**: vector `CLT+` monogram, a `Ferramentas` button on desktop (`.site-menu`) that opens a panel with the three journeys and marks the current tool, below `768px` a visible menu row (`.mobile-menu`) that shows the current tool and a chevron, and opens the full list of tools on tap and a gear link to the settings page, which holds the palette picker (System mode, Latte, Frappé, Macchiato and Mocha, each previewed with its real colors) and the privacy controls.
- **Home**: split hero. Headline, one primary action (`Calcular meu salário`) and one quiet link on the left, a calculated payslip (gross pay, INSS, IRRF, net pay) on the right. Below, the catalog in two columns grouped by journey (`Salário e adicionais` on the left, `Férias e calendário` and `Saída da empresa` stacked on the right).
- **Surfaces**: forms are flat (hairline border, transparent) with fields on `--color-paper`. The payslip (home sample and result cards) is the only raised paper, with a soft neutral shadow on Latte.
- **Calculators**: `460px 1fr` grid on desktop, form on the left with unified quick-add chips (`ItemList`), statement on the right (`ResultCard`) and a sticky bar on mobile.
- **Accessibility**: skip link (`#main`), touch targets `>= 44px` on main controls and full respect for `prefers-reduced-motion`.

\* On Latte, `--color-positive`, `--color-primary-strong` (`#1750c4`) and `--color-warn-text` (`#8c5a0a`) are darkened variants of Green, Blue and Yellow: the official Latte values do not reach 4.5:1 for text on the light surfaces. The `*-soft` tints are derived from the flavors and are not part of the Catppuccin palette. Every other token is an official Catppuccin color.

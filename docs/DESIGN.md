# Design System — CLT+

## Visual Direction

**Payslip & CTPS work booklet** on the official **Catppuccin** palette (4 flavors: **Latte** as the light default, **Macchiato** as the dark default, plus **Frappé** and **Mocha**).

## Typography

- **UI & Display**: `Inter Variable` (`@fontsource-variable/inter`)
- **Technical labels, metadata & effective periods**: `Inter Variable` with weight and size hierarchy
- **Financial numbers**: `font-variant-numeric: tabular-nums` on every input value, table and result.

## Color Tokens (Catppuccin)

| Token                       | Latte (Light default) | Frappé    | Macchiato (Dark default) | Mocha     |
| --------------------------- | --------------------- | --------- | ------------------------ | --------- |
| `--color-bg` (Base)         | `#eff1f5`             | `#303446` | `#24273a`                | `#1e1e2e` |
| `--color-surface` (Card)    | `#ccd0da`             | `#414559` | `#363a4f`                | `#313244` |
| `--color-surface-alt`       | `#bcc0cc`             | `#51576d` | `#494d64`                | `#45475a` |
| `--color-text` (Text)       | `#4c4f69`             | `#c6d0f5` | `#cad3f5`                | `#cdd6f4` |
| `--color-muted` (Subtext)   | `#5c5f77`             | `#a5adce` | `#a5adcb`                | `#a6adc8` |
| `--color-border` (Surface0) | `#ccd0da`             | `#414559` | `#363a4f`                | `#313244` |
| `--color-primary` (Blue)    | `#1e66f5`             | `#8caaee` | `#8aadf4`                | `#89b4fa` |
| `--color-positive` (Green)  | `#276b1d`             | `#a6d189` | `#a6da95`                | `#a6e3a1` |
| `--color-negative` (Red)    | `#d20f39`             | `#e78284` | `#ed8796`                | `#f38ba8` |
| `--color-holiday` (Peach)   | `#fe640b`             | `#ef9f76` | `#f5a97f`                | `#fab387` |

## Layout & Components

- **Header**: vector `CLT+` monogram, direct desktop navigation with an active underline, a dedicated horizontally scrollable bar below `768px` (`.mobile-nav`) and a gear link to the settings page, which holds the palette picker (System mode, Latte, Frappé, Macchiato and Mocha, each previewed with its real colors) and the privacy controls.
- **Home**: “Calculadoras CLT” title, with `Salário líquido` (net salary) featured as a calculated statement of gross pay, INSS, IRRF and net pay, next to a catalog grouped by journey (`Salário e adicionais`, `Férias e calendário`, `Saída da empresa` — salary and extras, vacation and calendar, leaving the company).
- **Calculators**: `460px 1fr` grid on desktop, form on the left with unified quick-add chips (`ItemList`), statement on the right (`ResultCard`) and a sticky bar on mobile.
- **Accessibility**: skip link (`#main`), touch targets `>= 44px` on main controls and full respect for `prefers-reduced-motion`.

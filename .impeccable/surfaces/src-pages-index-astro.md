---
version: 1
slug: 'src-pages-index-astro'
primary_target: 'src/pages/index.astro'
related_targets: ['src/layouts/Base.astro', 'src/styles/global.css']
---

# CLT+ — Visual Direction & Interface Architecture

- **Mode**: Operate (utility tool for real-time Brazilian labor-law calculations)
- **Audience**: Brazilian CLT workers checking salary, vacation, 13th salary, overtime and termination on phone or desktop
- **Primary action**: Enter real values and read the itemized statement instantly
- **Constraints**: `CLT+` name, light and dark themes, blue as the brand's primary color, 100% client-side, calculation logic preserved

## Direction contract

- **THESIS**: CLT+ drops the generic "SaaS dashboard with blue icon cards" look and takes on the clarity of a **Brazilian editorial payslip statement** — every number has tabular weight, every calculator is organized by CLT life moment (salary & extras, vacation, leaving the company) and the brand is anchored in the blue of the work booklet (CTPS).
- **OWN-WORLD**: official Catppuccin palette in 4 flavors (Latte light default, Macchiato dark default, plus Frappé and Mocha); Catppuccin Blue as the primary color, Green for net amounts, Red for deductions, Peach for holidays; `Inter Variable` with `tabular-nums` for every financial value. Tokens live in `src/styles/global.css` and `docs/DESIGN.md`.
- **STORY**: The visitor opens the home page, spots their situation right away without scanning identical boxes, enters the calculator they need, types their salary and reads a clean statement with full transparency on the 2026 rates and 100% local privacy.
- **FIRST VIEWPORT**: Lean header with the `CLT+` work-booklet monogram, direct navigation (including a horizontal mobile bar below `768px`) and an accessible theme picker; on the home page, a direct title with an effective-period seal (`Tabelas 2026 · Cálculo 100% local`) and the main calculator (`Salário líquido`) featured next to the catalog grouped by context, with no orphan card.
- **FORM**: Candidate 5 — _Payslip & CTPS work booklet_ (strengthened by the type-scale discipline of `variable-font-specimen` and the journey/color organization of `wayfinding-cartography-signage-midnight-transit-diagram`), `seed:f55b5c4632c8b559`.
- **FINISH**: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

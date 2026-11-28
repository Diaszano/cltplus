---
version: 1
slug: 'src-pages-index-astro'
primary_target: 'src/pages/index.astro'
related_targets: ['src/layouts/Base.astro', 'src/styles/global.css']
---

# CLT+ — Direção Visual & Arquitetura de Interface

- **Modo**: Operate (ferramenta utilitária de cálculo trabalhista em tempo real)
- **Público**: Trabalhadores CLT brasileiros conferindo salário, férias, 13º, horas extras e rescisão no celular ou desktop
- **Ação principal**: Preencher valores reais e ler o demonstrativo discriminado instantaneamente
- **Restrições**: Nome `CLT+`, suporte a tema claro e escuro, azul como cor primária da marca, 100% client-side, lógica matemática preservada

## Direction contract

- **THESIS**: O CLT+ abandona o visual genérico de "dashboard SaaS com cards de ícone azul" e assume a clareza de um **Demonstrativo / Contracheque Editorial Brasileiro** — onde cada número tem peso tabular, cada cálculo é organizado por momento da vida CLT (Salário & Extras, Férias, Saída) e a marca se ancora no azul da Carteira de Trabalho (CTPS).
- **OWN-WORLD**: Papel de extrato quente no claro (`#F5F3EE`, superfícies `#FFFFFF` e `#ECEAE3`, tinta `#141923`) e grafite técnico no escuro (`#111419`, superfícies `#181C23`), azul CTPS (`#163F8C` claro / `#76A2FF` escuro), verde-folha para líquido (`#0E6B42` / `#3CD087`), carmim para descontos (`#B42318` / `#FF7A70`), tipografia `Schibsted Grotesk Variable` + `JetBrains Mono Variable` para índices, alíquotas e tabelas.
- **STORY**: O visitante abre a home, identifica imediatamente sua situação sem varrer 7 caixas idênticas, entra na calculadora desejada, digita seu salário e lê um demonstrativo limpo com total transparência das alíquotas de 2026 e privacidade 100% local.
- **FIRST VIEWPORT**: Cabeçalho enxuto com monograma autoral `CLT+`, navegação direta (inclusive barra móvel horizontal em `< 768px`) e alternador de tema acessível; na Home, título direto com selo de vigência (`Tabelas 2026 · Cálculo 100% local`), calculadora principal (`Salário líquido`) em destaque ao lado do catálogo agrupado por contexto sem card órfão.
- **FORM**: Candidato 5 — _Contracheque & Caderneta CTPS_ (elevado pela disciplina de escala tipográfica e rótulos monospace de `variable-font-specimen` e pela organização por jornada/cor de `wayfinding-cartography-signage-midnight-transit-diagram`), `seed:f55b5c4632c8b559`.
- **FINISH**: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

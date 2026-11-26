# CLT+ — Design

Data: 2026-11-26

## Intenção e porquê

Um site com ferramentas úteis para trabalhadores CLT. Primeiro uso: o autor e amigos, que trabalham em Belo Horizonte (MG). Depois: aberto ao público. Sempre gratuito e sem login.

A primeira versão tem quatro ferramentas:

1. **Salário líquido**: bruto → descontos (INSS, IRRF, outros) → líquido.
2. **Valor das férias**: férias + 1/3, com opção de vender parte dos dias (abono pecuniário, até 1/3).
3. **Salário no mês das férias**: quanto a pessoa recebe e quando, no mês em que sai de férias e no mês seguinte.
4. **Melhor data para férias**: sugere os períodos que rendem mais dias de folga seguidos, usando o calendário de feriados de BH.

"Outras coisas a mais" ficam para depois (ex.: 13º, rescisão, hora extra). Fora do escopo desta versão.

## Objetivos

- Contas corretas pelas regras vigentes, com cada desconto mostrado linha a linha (a pessoa entende de onde vem cada valor).
- Funciona bem no celular: a maioria vai abrir pelo link no WhatsApp.
- Rápido e sem cadastro: abriu, digitou, viu o resultado.
- Pronto para virar público sem reescrever: cada ferramenta tem sua página e URL.

## Não-objetivos

- Login, conta, salvar histórico no servidor.
- Cobrar ou exibir anúncios (por ora).
- Cobertura de feriados municipais fora de BH nesta versão.
- Casos raros: rescisão, salário variável complexo (comissões), múltiplos vínculos, regimes de jornada fora do padrão (12x36).

## Anti-objetivos (falha mesmo se "funcionar")

- Mostrar um número errado com cara de certeza. Toda tela de resultado diz que o valor é estimado, com a vigência das tabelas usadas.
- Enviar os dados digitados para qualquer servidor. Tudo é calculado no navegador.
- Sugerir data de férias que a lei não permite.

## Restrições

- Sem backend, sem banco de dados. Site estático.
- Runtime/ferramentas: Bun (já definido no `mise.toml`, versão 1.4.5).
- Hospedagem gratuita de site estático (GitHub Pages, Cloudflare Pages ou similar; escolha do builder).
- Tabelas de INSS e IRRF mudam todo ano (em geral em janeiro). Precisam ser fáceis de atualizar.

## Abordagens consideradas

| Abordagem | Prós | Contras |
|---|---|---|
| **Astro + TypeScript, site estático (escolhida)** | Uma página por ferramenta, carrega rápido, bom para SEO quando abrir ao público, pouco JS | Mais um framework |
| SPA React + Vite | Interatividade fácil, popular | SEO pior, que pesa na fase pública |
| Next.js com servidor | Completo | Resolve problemas que não existem (login, banco, API); mais custo e complexidade |

O usuário escolheu **Astro**.

## Como funciona

### Estrutura

- Páginas: `/` (lista as ferramentas), `/salario-liquido`, `/ferias`, `/salario-mes-ferias`, `/melhor-data-ferias`.
- Lógica de cálculo em módulos TypeScript puros (sem dependência de UI), testados com `bun test`. A UI só lê os campos e mostra o resultado.
- Tabelas (INSS, IRRF, salário mínimo, dedução por dependente, desconto simplificado) em arquivos de dados versionados por ano. Atualizar = trocar/adicionar o arquivo do ano.
- Interatividade: o mínimo de JS no cliente para recalcular ao digitar. A escolha do mecanismo (script nativo no Astro ou uma "ilha" de framework) fica com o builder.

### Regras de cálculo (conferir cada número na fonte oficial antes de usar)

**Salário líquido**
- Entradas: salário base (o da carteira), uma lista de ganhos extras, número de dependentes e uma lista de descontos.
- Ganhos extras: comissão, bônus, hora extra, adicional noturno ou outro. Cada um em R$ ou em % do salário base. Somam ao bruto e entram na base do INSS e do IRRF. O vale-transporte em % é calculado sobre o salário base, sem os ganhos extras. PLR fica fora: tem tributação exclusiva própria (o aviso da tela diz isso). Cada desconto é informado em R$ ou em % do bruto, à escolha da pessoa. Já vêm na lista: vale-transporte (limite legal de 6% do bruto), vale-alimentação e plano de saúde. A pessoa pode remover ou adicionar outros (pensão, sindicato, empréstimo, outro). Pensão alimentícia também abate da base do IRRF.
- INSS progressivo por faixas, com teto (tabela vigente da Portaria Interministerial MPS/MF).
- IRRF: base = bruto − INSS − dependentes − pensão; ou usar o desconto simplificado mensal, o que for mais vantajoso para a pessoa. Aplicar as regras de 2026 da Lei 15.270/2025 (isenção até R$ 5.000 e redução parcial até R$ 7.350). Conferir os valores na Receita Federal.
- Saída: tabela com bruto, cada desconto, líquido.

**Valor das férias**
- Entradas: salário bruto, dias de férias (campo livre, 5 a 30), dias vendidos (campo livre, de 0 até 1/3 dos dias de direito), média de adicionais (opcional: horas extras, adicional noturno), dependentes.
- Férias = (salário + média) / 30 × dias, mais 1/3 constitucional.
- Abono pecuniário (até 1/3 do período, normalmente 10 dias) + 1/3 sobre ele: **isentos de INSS e IRRF**.
- INSS e IRRF sobre férias + 1/3. O IRRF das férias é calculado separado do salário do mês.
- Saída: valor bruto, descontos, líquido e data de pagamento (até 2 dias antes do início, art. 145 da CLT).

**Salário no mês das férias**
- Entradas: as mesmas das férias + data de início das férias + dia em que a empresa paga o salário (padrão: 5º dia útil do mês seguinte).
- Mostra uma linha do tempo: "dia X: recebe as férias (R$ …)"; "dia Y: recebe o saldo de salário dos dias trabalhados (R$ …)". O objetivo é responder "por que meu salário veio menor depois das férias?".
- INSS da competência considera salário dos dias trabalhados + férias juntos (com teto). Detalhe a confirmar pelo builder na legislação.
- *(Decisão do Claude)* Modelo padrão: o holerite seguinte paga só os dias trabalhados no mês; os dias de férias já foram pagos antes e não se repetem. Se as férias atravessam o mês, a parte do mês seguinte também já foi paga e sai do holerite seguinte. Campo opcional "recebe adiantamento (vale)? valor e dia" — se preenchido, entra na linha do tempo e é descontado no fechamento.

**Melhor data para férias**
- Entradas: ano, quantidade de dias que quer tirar (ou divisão em períodos), se trabalha aos sábados, se a empresa dá folga no Carnaval.
- Feriados nacionais (Lei 662/1949 e posteriores, incluindo 20/11 pela Lei 14.759/2023), calculados por regra, inclusive os móveis (Páscoa → Sexta-feira Santa, Corpus Christi, Carnaval).
- Feriados de BH: Sexta-feira Santa, Corpus Christi, Assunção (15/08), Imaculada Conceição (08/12). Conferir na lei municipal.
- Carnaval não é feriado por lei. Entra só se a pessoa marcar que a empresa folga.
- **Modo padrão (decidido pelo usuário):** a pessoa informa só o total de dias (30, ou 20 se vender 10) e o site sugere a divisão (1 a 3 períodos, dentro das regras legais) e as datas juntas.
- **Modo travado:** a pessoa informa a divisão (ex.: 15 + 10 + 5) e o site só escolhe as melhores datas para cada período.
- "Melhor" = maior total de dias de folga no ano somando todos os períodos (férias + fins de semana + feriados colados a cada período). Os períodos não podem se sobrepor nem se encostar. Empate: menos períodos vence (mais simples para a pessoa e para o RH).
- Cada opção mostra quanto rende a mais que tirar os mesmos dias numa data comum (ex.: "+6 dias de folga").
- Regras legais respeitadas:
  - Não pode começar nos 2 dias antes de feriado ou descanso semanal remunerado (art. 134 §3º).
  - Divisão em até 3 períodos: um com 14+ dias, os outros com 5+ dias (art. 134 §1º).
- Saída: as 3 a 5 melhores opções do ano, cada uma com início, fim, dias de férias usados, dias totais de folga, e um mini-calendário.
- *(Decisão do Claude)* Campo opcional "data de admissão". Se preenchido, só sugere datas dentro do período concessivo (arts. 134 e 137). Se vazio, mostra aviso: "confirme com o RH se o período está liberado".

### Tabelas e vigência *(decisão do Claude)*

- A tabela é escolhida pelo mês de pagamento.
- Se o ano ainda não tem tabela publicada (ex.: férias pagas em jan/2027 calculadas em nov/2026), usa a mais recente disponível e mostra o aviso "tabela de 2027 ainda não publicada; usando a de 2026".
- Todo resultado mostra "Tabelas vigentes: <ano>".

### Privacidade e terceiros *(decisão do Claude)*

- Versão para amigos: nenhum analytics, nenhum script ou fonte de terceiros (fontes servidas pelo próprio site).
- Analytics sem cookies (contagem de visitas, sem dados digitados) pode entrar no lançamento público, junto com uma nota de privacidade. Decisão adiada para essa fase.

## O que foi decidido

- Público: autor e amigos em BH agora, aberto ao público depois.
- Gratuito, sem login.
- Feriados municipais: só BH nesta versão.
- Stack: Astro + TypeScript, Bun, site estático, cálculos no navegador.
- Melhor data: o site sugere a divisão por padrão, com opção de a pessoa travar a própria divisão.

## Visual

- Telas no Penpot (página "Telas"): Início, Salário líquido, Valor das férias, Salário no mês das férias, Melhor data para férias, em versão mobile (390 px, fileira de cima) e desktop (1440 px, fileira de baixo). São a referência visual.
- Desktop: cabeçalho com navegação entre as ferramentas e botão de tema; conteúdo centralizado com 1120 px; páginas de ferramenta em duas colunas (dados à esquerda, resultado à direita).
- Tablet (referência "Tablet · 02"): cabeçalho do desktop, uma coluna de até 640 px centralizada. Regra: abaixo de ~1024 px, uma coluna; a partir daí, duas.
- Mobile: botão de tema no cabeçalho; lista "Outras ferramentas" no fim de cada página de ferramenta.
- Barra fixa com o resultado no rodapé (mobile e tablet) nas telas de salário líquido e férias: mostra o valor principal e "Ver detalhes" leva ao card de resultado. Some quando o card de resultado está visível na tela.
- Cards são componentes do Penpot: o principal fica na tela mobile e o desktop/tablet usam instâncias. Mudança no card mobile vale para todos.
- Quadro "Estados · Campos e resultado": padrão, foco (contorno azul 2 px + halo), erro (borda e mensagem vermelhas abaixo do campo, com ícone, dizendo o problema e como corrigir), desabilitado e resultado vazio ("R$ —" + instrução).
- Sem rótulos em maiúsculas acima de títulos, sem caracteres de texto como ícone (tudo SVG estilo Lucide) e sem cards dentro de cards.
- Tema claro e escuro: tokens de cor no Penpot (conjuntos `Cores/Claro` e `Cores/Escuro`, temas no grupo "Modo"). Os mesmos nomes de token (`color.bg`, `color.surface`, `color.primary` etc.) viram variáveis CSS no site.
- O site segue o tema do aparelho (`prefers-color-scheme`) e tem um botão para trocar manualmente. *(Decisão do Claude.)*
- Fonte: Plus Jakarta Sans, servida pelo próprio site.

### Acessibilidade (WCAG 2.2 AA)

- Contraste dos tokens conferido nos dois temas: texto ≥ 4,5:1; bordas de campo e estados de switch ≥ 3:1. No escuro, o texto sobre o azul é escuro (`color.on-primary` = `#0B1020`). Qualquer token novo passa pela mesma conta.
- Texto mínimo de 12 px; corpo de 15–16 px.
- Áreas de toque: segmentados e unidade R$/% com ~44 px de altura; "Remover" e chips com área clicável de pelo menos 32 px.
- Botão de tema (só ícone) precisa de `aria-label` ("Alternar tema claro/escuro").
- Contorno de foco visível em todos os campos e botões (não está desenhado no Penpot; usar `color.primary` com 2 px de espessura).
- Calendário não depende só de cor: legenda visível e, no código, cada dia com texto acessível ("8 de fevereiro, Carnaval").
- Valores negativos sempre com o sinal "−", não só em vermelho.

## O que fica com o builder

- Tamanhos intermediários (tablet): transição entre o layout mobile e o desktop.
- Hospedagem estática e deploy.
- Mecanismo de interatividade no cliente.
- Formato dos arquivos de tabelas e feriados.
- Busca dos valores oficiais vigentes e casos de teste com exemplos conferidos à mão.

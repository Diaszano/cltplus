# Regras de cálculo

[English version](../en/calculations.md) · [Índice](../README.md)

Este documento descreve como cada calculadora chega ao resultado. A fonte da verdade é o código em `src/lib/`; os testes em `tests/` têm exemplos com valores.

> [!NOTE]
> Os valores são **estimativas educativas**. Acordos coletivos, regras internas da empresa e situações específicas podem mudar o resultado.

## Convenções gerais

- **Arredondamento:** todo valor monetário é arredondado para centavos com `round2`.
- **Divisor de horas:** depende da escala. `5x2` usa `5 × horas por dia × 5` (8h/dia → 200h), `6x1` usa `6 × horas por dia × 5`, `12x36` usa 210h e a escala personalizada usa o divisor informado. Sem escala, o padrão é 220h.
- **Hora noturna:** vale 52m30s. Uma hora de relógio equivale a `60 / 52,5` horas noturnas, com adicional de 20%.
- **Período tributário:** o INSS usa a tabela da competência; o IRRF usa a tabela da data de pagamento (veja [Arquitetura](arquitetura.md#tabelas-por-vigência)).

## Tabelas de 2026

Fontes: Portaria Interministerial MPS/MF nº 13/2026 (INSS) e Lei nº 15.270/2025 (IRRF).

**INSS (progressivo por faixa):**

| Faixa de salário             | Alíquota |
| ---------------------------- | -------- |
| até R$ 1.621,00              | 7,5%     |
| de R$ 1.621,01 a R$ 2.902,84 | 9%       |
| de R$ 2.902,85 a R$ 4.354,27 | 12%      |
| de R$ 4.354,28 a R$ 8.475,55 | 14%      |

Acima de R$ 8.475,55 (teto), a contribuição não aumenta.

**IRRF (mensal):**

| Base de cálculo              | Alíquota | Parcela a deduzir |
| ---------------------------- | -------- | ----------------- |
| até R$ 2.428,80              | —        | —                 |
| de R$ 2.428,81 a R$ 2.826,65 | 7,5%     | R$ 182,16         |
| de R$ 2.826,66 a R$ 3.751,05 | 15%      | R$ 394,16         |
| de R$ 3.751,06 a R$ 4.664,68 | 22,5%    | R$ 675,49         |
| acima de R$ 4.664,68         | 27,5%    | R$ 908,73         |

- Dedução por dependente: R$ 189,59.
- Desconto simplificado: R$ 607,20.
- **Redução da Lei 15.270/2025:** com renda tributável até R$ 5.000, o imposto é reduzido em até R$ 312,89 (na prática, zera). Entre R$ 5.000,01 e R$ 7.350, a redução é `R$ 978,62 − 0,133145 × renda`, limitada ao imposto calculado.

## INSS

O salário é dividido nas faixas e cada parte paga a sua alíquota. A soma é arredondada de forma acumulada, para que as faixas mostradas no "Como foi calculado?" somem exatamente o valor descontado.

## IRRF

O motor calcula as duas bases e usa a que der **menos imposto**:

- **Deduções legais:** renda tributável − INSS − dependentes × R$ 189,59 − pensão alimentícia.
- **Desconto simplificado:** renda tributável − R$ 607,20.

Depois aplica a tabela e, por fim, a redução da Lei 15.270/2025.

## Salário líquido

`src/lib/net-salary.ts`

1. **Ganhos extras** podem ser informados em valor, % do salário base ou horas:
   - Hora extra: `salário / divisor × (1 + 50% ou 100%) × horas`.
   - Adicional noturno: `salário / divisor × 20% × horas × 60/52,5`.
   - Prêmio: entra no IRRF, mas não no INSS.
   - Verba isenta (ex.: auxílio indenizatório): não entra em INSS nem IRRF, mas soma no líquido.
2. **Descontos:**
   - Vale-transporte em %: calculado sobre o **salário base** e limitado a 6% (Lei 7.418/1985).
   - Vale-alimentação no PAT: % sobre o custo do benefício, limitado a 20%.
   - Faltas: reduzem a base do INSS e do IRRF.
   - Pensão alimentícia: entra como dedução legal do IRRF.
   - Outros descontos em % incidem sobre o bruto.
3. **Líquido** = bruto + verbas isentas − INSS − IRRF − descontos.

## 13º salário

`src/lib/thirteenth.ts`

- Base = salário + média de adicionais. Bruto = `base × meses trabalhados / 12`.
- **1ª parcela:** 50% do bruto, sem descontos (Lei 4.749/1965).
- **2ª parcela:** bruto − 1ª parcela − INSS − IRRF − pensão.
- O INSS e o IRRF incidem sobre o 13º inteiro, com tributação exclusiva na fonte (separada do salário do mês).

## Férias

`src/lib/vacation.ts`

- Diária = (salário + média de adicionais) / 30.
- Férias = diária × dias (de 5 a 30), mais 1/3 constitucional.
- INSS e IRRF incidem sobre férias + 1/3.
- **Abono pecuniário** (venda de até 10 dias, com férias + abono ≤ 30): isento de INSS e IRRF. O 1/3 sobre o abono não paga INSS, mas entra na base do IRRF (Solução de Consulta Cosit nº 209/2021).
- **Adiantamento do 13º** (opcional): metade de (salário + média), sem descontos.

## Salário no mês das férias

`src/lib/vacation-month.ts`

Monta a linha do tempo do que cai na conta:

1. **Recibo de férias:** pago até 2 dias antes do início (art. 145 da CLT). Se essa data cair em fim de semana ou feriado, recua para o dia útil anterior.
2. **Adiantamento salarial** (vale), se a empresa paga.
3. **Salário dos dias trabalhados** em cada mês tocado pelas férias, pago no dia escolhido: o n-ésimo dia útil (domingos e feriados não contam) ou um dia fixo do mês.

O INSS já retido no recibo de férias é rateado entre as competências, sem passar do INSS devido em cada mês.

## Hora extra

`src/lib/overtime.ts`

- Valor da hora = salário / divisor.
- 50%: `hora × 1,5`. 100%: `hora × 2`.
- Noturna: `hora × 1,2 × 1,5 × horas × 60/52,5`. O adicional noturno integra a base da hora extra noturna (OJ 97 da SDI-1 do TST).
- **Reflexo no DSR** (opcional): `total de horas extras / dias úteis × domingos e feriados` (padrão: 25 e 5), conforme a Lei 605/1949 e a Súmula 172 do TST.
- O impacto em INSS e IRRF é **marginal**: a diferença entre o imposto do salário com e sem as horas extras.
- O FGTS (8%) aparece como informação; não sai do bolso.

## Valor da hora

`src/lib/hourly-rate.ts`

A partir do salário e da escala: hora bruta, hora líquida (líquido do mês / divisor), valor do dia, do minuto, da hora extra 50% e 100% e da hora noturna. Também simula quanto valem N horas.

## Rescisão

`src/lib/termination.ts`

**Aviso prévio** (Lei 12.506/2011): 30 dias + 3 por ano completo, até 90 dias.

| Motivo                   | Aviso indenizado                  | 13º proporcional | Férias proporcionais | Multa do FGTS | Saque do FGTS | Seguro-desemprego |
| ------------------------ | --------------------------------- | ---------------- | -------------------- | ------------- | ------------- | ----------------- |
| Demissão sem justa causa | Empresa paga o aviso              | Sim              | Sim                  | 40%           | 100%          | Pode ter direito  |
| Acordo (art. 484-A)      | Empresa paga metade               | Sim              | Sim                  | 20%           | 80%           | Não               |
| Pedido de demissão       | Desconta 1 salário se não cumprir | Sim              | Sim (Súmula 261 TST) | —             | —             | Não               |
| Justa causa              | —                                 | Não              | Não                  | —             | —             | Não               |

Outras regras:

- O aviso indenizado **projeta** a data de saída, e essa projeção conta para os avos de 13º e de férias.
- **13º:** 1 avo por mês com pelo menos 15 dias de contrato. O adiantamento já recebido é descontado.
- **Férias vencidas** + 1/3: devidas em qualquer motivo, inclusive justa causa (art. 146).
- **Férias proporcionais** + 1/3: contadas desde o início do período aquisitivo atual.
- **Impostos:** INSS e IRRF incidem separadamente sobre o saldo de salário e sobre o 13º. Aviso indenizado e férias indenizadas são isentos.
- **FGTS:** 8% sobre saldo + 13º + aviso, somado ao saldo informado. A multa incide sobre esse total.

## Comparar propostas

**CLT × CLT** (`src/lib/offers.ts`): calcula o líquido mensal de cada proposta (com os descontos informados) e compara líquido, benefícios e líquido + benefícios.

**CLT × PJ** (`src/lib/clt-pj.ts`), em valores anuais e com as tabelas de dezembro do ano:

- **CLT:** 11 meses de líquido + férias de 30 dias (líquido) + 13º (líquido) − descontos × 12, mais benefícios × meses. O FGTS (12 × 8% do salário + 8% das férias brutas) pode ser incluído ou não.
- **PJ:** faturamento × meses − imposto (alíquota informada) − custos × 12 − encargos × 12, mais benefícios × 12.
- **Equivalência:** encontra, com precisão de centavo, o menor faturamento PJ (ou salário CLT) que iguala o total anual da outra proposta.
- **Imposto do PJ desconhecido:** o botão “Não sei o imposto” estima a alíquota efetiva do Simples Nacional para serviços (`src/lib/simples.ts`): `(faturamento × alíquota da faixa − parcela a deduzir) ÷ faturamento`, com as tabelas dos Anexos III e V da LC 123/2006 (art. 18 §1º-A). O faturamento do ano é o valor da nota × os meses faturados. O Anexo III vale quando a folha de salários (com encargos e pró-labore) é 28% ou mais do faturamento (§§ 5º-J e 24); abaixo disso vale o Anexo V (§ 5º-M). A estimativa vai até R$ 3,6 milhões por ano e não vale para MEI.

## Melhor data para férias

`src/lib/calendar/best-dates.ts`

- **Dias de descanso:** domingo, sábado (se a pessoa não trabalha aos sábados) e feriados.
- **Início válido** (art. 134 §3º): precisa ser dia útil e não pode cair nos 2 dias antes de um feriado ou de um domingo.
- **Divisão** (art. 134 §1º): de 1 a 3 períodos, cada um com pelo menos 5 dias. Com 24 dias ou mais, um dos períodos precisa ter pelo menos 14; abaixo de 24 dias essa exigência não vale e cabem até 2 períodos.
- **Divisão escolhida por você:** começa com um único período com todos os dias. Dá para adicionar um 2º período a partir de 10 dias (5 + 5) e um 3º a partir de 24 (14 + 5 + 5). Cada período novo nasce com 5 dias, e o primeiro fica com o resto; mudar o total de dias refaz a divisão.
- **Antecedência** (art. 135): a primeira data sugerida fica a pelo menos 30 dias de hoje.
- **Período concessivo** (opcional): com a data de admissão, só sugere datas que a empresa pode liberar.
- **Ordenação:** primeiro o maior total de dias seguidos de folga, depois o maior ganho em relação aos dias de férias usados.
- **Exportação:** os períodos escolhidos podem ser baixados como `.ics` (`calendar/ics.ts`).

**Feriados** (`calendar/holidays.ts`): nacionais, mais os locais de Belo Horizonte, São Paulo, Rio de Janeiro, Brasília, Curitiba, Porto Alegre, Salvador, Recife, Fortaleza e Florianópolis. Carnaval e Corpus Christi são opcionais onde não são feriado oficial.

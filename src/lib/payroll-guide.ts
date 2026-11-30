import { withBase } from './url';

export type PayrollGuideId =
  | 'inss'
  | 'irrf'
  | 'vale-transporte'
  | 'vale-alimentacao'
  | 'faltas'
  | 'pensao'
  | 'fgts'
  | 'decimo-terceiro'
  | 'horas-extras'
  | 'adicional-noturno'
  | 'adicionais-risco'
  | 'adicional-transferencia'
  | 'verbas-nao-salariais'
  | 'salario-utilidade'
  | 'base-inss'
  | 'salario-familia'
  | 'afastamento-doenca'
  | 'sindicato'
  | 'descontos-permitidos'
  | 'aviso-previo'
  | 'multa-fgts'
  | 'rescisao-acordo';

type GuideSource = { label: string; href: string };

type GuideEntry = {
  id: PayrollGuideId;
  title: string;
  keywords: string;
  incidence: string;
  basis: string;
  exceptions: string;
  source: GuideSource;
  reviewedOn: string;
};

export const cltSource: GuideSource = {
  label: 'CLT compilada',
  href: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
};

export const payrollGuide: GuideEntry[] = [
  {
    id: 'inss',
    title: 'INSS',
    keywords: 'previdência contribuição previdenciária seguridade social',
    incidence:
      'A contribuição previdenciária costuma aparecer como desconto na folha do empregado.',
    basis:
      'Cada alíquota incide sobre a parte da remuneração sujeita à contribuição que cai na sua faixa, até o teto da competência.',
    exceptions:
      'Com mais de um emprego, as remunerações dos vínculos entram juntas na apuração mensal até o teto.',
    source: {
      label: 'INSS · tabela de contribuição mensal',
      href: 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
    },
    reviewedOn: '2026-11-28',
  },
  {
    id: 'irrf',
    title: 'IRRF · Imposto de Renda Retido na Fonte',
    keywords: 'ir imposto de renda desconto simplificado retenção',
    incidence:
      'A fonte pagadora pode reter parte do Imposto de Renda sobre rendimentos tributáveis.',
    basis:
      'A base parte dos rendimentos tributáveis e considera as deduções legais cabíveis ou o desconto simplificado mensal. A redução de 2026, quando aplicável, é calculada a partir dos rendimentos tributáveis e abatida do imposto apurado.',
    exceptions:
      'Verbas como o 13º podem ter apuração separada. A declaração anual tem critérios próprios.',
    source: {
      label: 'Receita Federal · tabelas de 2026',
      href: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026',
    },
    reviewedOn: '2026-11-28',
  },
  {
    id: 'vale-transporte',
    title: 'Vale-transporte',
    keywords: 'vt condução deslocamento passagem',
    incidence:
      'A participação do empregado pode ser descontada quando ele recebe vale-transporte para o deslocamento entre casa e trabalho.',
    basis:
      'A regra geral considera o menor valor entre o custo dos vales fornecidos e 6% do salário básico, excluídos adicionais e vantagens.',
    exceptions:
      'A quantidade de vales fornecidos no período e o acordo ou a convenção coletiva podem alterar o desconto aplicado.',
    source: {
      label: 'Decreto nº 10.854/2021 · vale-transporte',
      href: 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/decreto/d10854.htm',
    },
    reviewedOn: '2026-11-28',
  },
  {
    id: 'vale-alimentacao',
    title: 'Vale-alimentação e vale-refeição',
    keywords: 'va vr benefício alimentação refeição coparticipação pat',
    incidence:
      'O desconto corresponde à participação do trabalhador no custeio do benefício de alimentação.',
    basis:
      'No Programa de Alimentação do Trabalhador (PAT), essa participação é limitada a 20% do custo direto do benefício.',
    exceptions:
      'A participação efetiva depende do benefício fornecido e das condições aplicáveis na empresa. Use o valor do holerite quando ele estiver disponível.',
    source: {
      label: 'Ministério do Trabalho e Emprego · perguntas sobre o PAT',
      href: 'https://www.gov.br/trabalho-e-emprego/pt-br/servicos/empregador/programa-de-alimentacao-do-trabalhador-pat/faq-atualizacao-cgsst_ago23.pdf',
    },
    reviewedOn: '2026-11-28',
  },
  {
    id: 'faltas',
    title: 'Faltas',
    keywords: 'ausência atraso absenteísmo atestado dias horas',
    incidence: 'Faltas ou horas sem remuneração podem aparecer como desconto na folha.',
    basis:
      'Confira a duração da ausência e o valor do dia ou da hora de trabalho usado pela folha.',
    exceptions:
      'A CLT prevê ausências sem prejuízo do salário em situações como as do art. 473. A convenção coletiva pode prever outras hipóteses.',
    source: { ...cltSource, label: 'CLT · art. 473' },
    reviewedOn: '2026-11-28',
  },
  {
    id: 'pensao',
    title: 'Pensão alimentícia',
    keywords: 'alimentos desconto judicial alimentando',
    incidence:
      'A pensão alimentícia pode ser descontada diretamente da folha conforme a determinação aplicável.',
    basis:
      'O valor ou a porcentagem e as verbas consideradas seguem os termos da decisão, do acordo homologado ou do título aplicável.',
    exceptions:
      'Para deduzir a pensão do Imposto de Renda, o pagamento precisa atender aos requisitos da Receita Federal.',
    source: {
      label: 'Receita Federal · perguntas e respostas do IRPF 2026',
      href: 'https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/dirpf/p-r-irpf-2026-v1-0-2026-04-18.pdf',
    },
    reviewedOn: '2026-11-28',
  },
  {
    id: 'fgts',
    title: 'FGTS',
    keywords: 'fundo de garantia depósito 8% conta vinculada aprendiz',
    incidence:
      'O FGTS não sai do seu salário: a empresa deposita o valor numa conta vinculada em seu nome.',
    basis:
      'O depósito mensal é de 8% da remuneração paga ou devida no mês anterior, feito até o dia 20 de cada mês. A base inclui as parcelas dos arts. 457 e 458 da CLT e o 13º salário.',
    exceptions:
      'No contrato de aprendizagem, a alíquota é de 2%. Se o FGTS aparecer como desconto no seu holerite, vale perguntar ao RH.',
    source: {
      label: 'Lei nº 8.036/1990 · art. 15',
      href: 'https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm#art15',
    },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'decimo-terceiro',
    title: '13º salário',
    keywords: 'gratificação natalina adiantamento primeira parcela dezembro',
    incidence: 'O 13º salário é pago em duas partes: um adiantamento e a parcela final.',
    basis:
      'O adiantamento, pago de uma só vez entre fevereiro e novembro, é de metade do salário recebido no mês anterior. A parcela final é paga até 20 de dezembro, descontando o adiantamento.',
    exceptions:
      'Quem pedir em janeiro pode receber o adiantamento junto com as férias. Faltas legais e justificadas não são descontadas do 13º. Na rescisão sem justa causa, ele é calculado sobre a remuneração do mês da rescisão.',
    source: {
      label: 'Lei nº 4.749/1965 · 13º salário',
      href: 'https://www.planalto.gov.br/ccivil_03/leis/l4749.htm',
    },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'horas-extras',
    title: 'Horas extras',
    keywords: 'he hora extra adicional 50% banco de horas compensação jornada',
    incidence: 'As horas trabalhadas além da jornada aparecem como provento.',
    basis:
      'A hora extra é paga com acréscimo de pelo menos 50% sobre a hora normal. A jornada pode ser acrescida de até 2 horas extras por dia, por acordo individual, convenção coletiva ou acordo coletivo.',
    exceptions:
      'O banco de horas pode substituir o pagamento: por acordo individual escrito, a compensação vai até 6 meses; por acordo ou convenção coletiva, até 1 ano. A compensação no mesmo mês pode ser combinada por acordo individual. Se o contrato terminar sem a compensação completa, as horas não compensadas são pagas.',
    source: { label: 'CLT · art. 59', href: `${cltSource.href}#art59` },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'adicional-noturno',
    title: 'Adicional noturno',
    keywords: 'trabalho noturno 22h 5h hora reduzida madrugada',
    incidence: 'Quem trabalha à noite recebe um valor a mais, que aparece como provento.',
    basis:
      'O trabalho entre 22h e 5h é pago com acréscimo de pelo menos 20% sobre a hora diurna, e cada hora noturna conta como 52 minutos e 30 segundos.',
    exceptions:
      'Na escala 12x36, o pagamento mensal pactuado abrange o descanso semanal e os feriados, e as prorrogações do trabalho noturno são consideradas compensadas (art. 59-A). Acordo ou convenção coletiva pode prever um acréscimo maior.',
    source: { label: 'CLT · art. 73', href: `${cltSource.href}#art73` },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'adicionais-risco',
    title: 'Insalubridade e periculosidade',
    keywords: 'adicional de risco insalubre perigoso 40% 20% 10% 30%',
    incidence:
      'Quem trabalha em condições insalubres ou perigosas recebe um adicional, que aparece como provento.',
    basis:
      'A insalubridade paga 40%, 20% ou 10% do salário mínimo, conforme o grau seja máximo, médio ou mínimo. A periculosidade paga 30% sobre o salário, sem os acréscimos de gratificações, prêmios ou participação nos lucros.',
    exceptions:
      'Quem tem direito aos dois adicionais precisa optar por um. Os limites de insalubridade e as atividades perigosas são definidos pela regulamentação do Ministério do Trabalho e Emprego.',
    source: { label: 'CLT · arts. 192 e 193', href: `${cltSource.href}#art192` },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'adicional-transferencia',
    title: 'Adicional de transferência',
    keywords: 'transferência mudança de cidade localidade 25%',
    incidence:
      'Quem é transferido para outra localidade por necessidade de serviço recebe um pagamento suplementar, que aparece como provento.',
    basis:
      'O adicional nunca é inferior a 25% dos salários que o empregado recebia na localidade de origem, enquanto durar a transferência.',
    exceptions:
      'A transferência que não muda o domicílio do empregado não conta. Para cargo de confiança, contrato que prevê a transferência e extinção do estabelecimento, a lei trata o caso de forma própria (art. 469, §§ 1º e 2º).',
    source: { label: 'CLT · art. 469', href: `${cltSource.href}#art469` },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'verbas-nao-salariais',
    title: 'Prêmios, abonos, ajuda de custo e diárias',
    keywords:
      'ajuda de custo diária viagem abono prêmio auxílio-alimentação comissão gorjeta gratificação',
    incidence:
      'Prêmios, abonos, ajuda de custo, diárias para viagem e auxílio-alimentação (que não pode ser pago em dinheiro) aparecem como proventos sem virar salário.',
    basis:
      'Mesmo pagas com habitualidade, essas verbas não integram a remuneração, não se incorporam ao contrato e não são base de encargo trabalhista ou previdenciário. Já a importância fixa estipulada, as gratificações legais e as comissões integram o salário, e as gorjetas compõem a remuneração.',
    exceptions:
      'Por lei, prêmio é a liberalidade em bens, serviços ou dinheiro concedida por desempenho superior ao ordinariamente esperado. A natureza de cada verba depende de como ela é paga e do que foi combinado.',
    source: { label: 'CLT · art. 457', href: `${cltSource.href}#art457` },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'salario-utilidade',
    title: 'Salário-utilidade e benefícios que não são salário',
    keywords:
      'in natura habitação plano de saúde vale-cultura seguro de vida previdência privada educação',
    incidence:
      'O que a empresa fornece além do dinheiro pode contar como salário, dependendo do tipo.',
    basis:
      'Alimentação, habitação, vestuário e outras prestações in natura fornecidas habitualmente compõem o salário. A habitação pode valer até 25% e a alimentação até 20% do salário contratual.',
    exceptions:
      'Não são salário: vestuário e equipamentos de trabalho, educação, transporte para o trabalho, assistência médica, hospitalar e odontológica (inclusive reembolsos), seguros de vida e de acidentes pessoais, previdência privada e vale-cultura.',
    source: { ...cltSource, label: 'CLT · art. 458' },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'base-inss',
    title: 'O que não entra na base do INSS',
    keywords:
      'salário de contribuição contribuição previdenciária verbas férias indenizadas abono pat',
    incidence:
      'Nem toda verba paga pela empresa entra na base de cálculo da contribuição previdenciária.',
    basis:
      'A lei lista o que não integra o salário de contribuição. Entre os itens: benefícios da previdência social (exceto o salário-maternidade), alimentação in natura dos programas aprovados do PAT, férias indenizadas com o respectivo adicional de 1/3 e o abono de férias dos arts. 143 e 144 da CLT.',
    exceptions: 'A lista tem outros itens e condições. Confira o texto da lei para o seu caso.',
    source: {
      label: 'Lei nº 8.212/1991 · art. 28, § 9º',
      href: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm#art28',
    },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'salario-familia',
    title: 'Salário-família',
    keywords: 'filhos cota dependentes menor de 14 anos',
    incidence:
      'Quem tem filho de até 14 anos, ou inválido de qualquer idade, e remuneração dentro do limite recebe uma cota por filho, paga pela empresa junto com o salário.',
    basis:
      'Em 2026, a cota é de R$ 67,54 por filho para quem recebe até R$ 1.980,38 por mês. O direito depende da remuneração que seria devida no mês, independentemente dos dias trabalhados.',
    exceptions:
      'Os valores mudam por portaria, em geral a cada ano. Confira a tabela do INSS para o período do seu pagamento.',
    source: {
      label: 'INSS · valor-limite do salário-família',
      href: 'https://www.gov.br/inss/pt-br/direitos-e-deveres/salario-familia/valor-limite-para-direito-ao-salario-familia',
    },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'afastamento-doenca',
    title: 'Afastamento por doença',
    keywords: 'atestado licença médica auxílio-doença primeiros 15 dias',
    incidence:
      'Nos primeiros 15 dias consecutivos de afastamento por doença, quem paga o salário integral é a empresa.',
    basis: 'O auxílio-doença do INSS é devido ao empregado a partir do 16º dia de afastamento.',
    exceptions:
      'Para os demais segurados, o auxílio-doença conta a partir do início da incapacidade. O direito e o valor do benefício dependem das regras da Previdência.',
    source: {
      label: 'Lei nº 8.213/1991 · art. 60',
      href: 'https://www.planalto.gov.br/ccivil_03/leis/l8213cons.htm#art60',
    },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'sindicato',
    title: 'Contribuição sindical e mensalidade',
    keywords: 'sindicato desconto autorização assistencial categoria',
    incidence: 'Contribuições ao sindicato só podem ser descontadas da folha se você autorizou.',
    basis:
      'A contribuição sindical é descontada na folha de março, só de quem autorizou de forma prévia e expressa, e corresponde à remuneração de um dia de trabalho por ano.',
    exceptions:
      'A mensalidade e outras contribuições ao sindicato também dependem da sua autorização (art. 545). O valor e o prazo dependem do que você autorizou.',
    source: { ...cltSource, label: 'CLT · arts. 545, 579, 580 e 582' },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'descontos-permitidos',
    title: 'Descontos que a empresa pode fazer',
    keywords: 'desconto ilegal dano dolo adiantamento armazém salário',
    incidence: 'A regra geral é que a empresa não pode descontar nada do salário.',
    basis:
      'Só são permitidos descontos de adiantamentos, de dispositivos de lei ou de contrato coletivo. Em caso de dano causado pelo empregado, o desconto é lícito se isso foi acordado ou se houve dolo.',
    exceptions:
      'A empresa que mantém armazém ou serviços para os empregados não pode coagir nem induzir ao uso (art. 462, § 2º). Se um desconto não se encaixa nesses casos, vale questionar o RH ou o sindicato.',
    source: { label: 'CLT · art. 462', href: `${cltSource.href}#art462` },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'aviso-previo',
    title: 'Aviso prévio',
    keywords: 'rescisão demissão 30 dias indenizado proporcional tempo de serviço',
    incidence: 'Na rescisão, o aviso prévio indenizado aparece como provento.',
    basis:
      'O aviso prévio é de 30 dias para quem tem até 1 ano de serviço na empresa. Cada ano completo acrescenta 3 dias, até 60 dias a mais, num total de até 90 dias.',
    exceptions:
      'Na rescisão por acordo entre empresa e empregado, o aviso prévio indenizado é pago pela metade (art. 484-A da CLT).',
    source: {
      label: 'Lei nº 12.506/2011 · aviso prévio',
      href: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12506.htm',
    },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'multa-fgts',
    title: 'Multa do FGTS na rescisão',
    keywords: 'demissão sem justa causa saque 40% 20% culpa recíproca força maior',
    incidence:
      'Na demissão sem justa causa, a empresa deposita a multa na sua conta do FGTS. Ela não sai do seu salário.',
    basis:
      'A multa é de 40% do total dos depósitos feitos na conta durante o contrato, atualizados e com juros. Na culpa recíproca ou na força maior reconhecida pela Justiça do Trabalho, é de 20%.',
    exceptions:
      'A rescisão por acordo tem regra própria: a multa é pela metade. Veja a ficha “Rescisão por acordo”.',
    source: {
      label: 'Lei nº 8.036/1990 · art. 18',
      href: 'https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm#art18',
    },
    reviewedOn: '2026-11-30',
  },
  {
    id: 'rescisao-acordo',
    title: 'Rescisão por acordo',
    keywords: 'acordo entre empregado e empregador 484-A metade multa saque 80% seguro-desemprego',
    incidence:
      'Quando empresa e empregado combinam a saída por acordo, algumas verbas são pagas pela metade.',
    basis:
      'O aviso prévio indenizado e a indenização sobre o saldo do FGTS (a multa) são devidos por metade, e as demais verbas trabalhistas, na integralidade. O saque do FGTS é de até 80% do valor dos depósitos.',
    exceptions: 'Essa forma de rescisão não permite o ingresso no Programa de Seguro-Desemprego.',
    source: { label: 'CLT · art. 484-A', href: `${cltSource.href}#art484a` },
    reviewedOn: '2026-11-30',
  },
];

export function payrollGuideHref(id: PayrollGuideId, base?: string): string {
  return withBase(`/guia#${id}`, base);
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function searchPayrollGuide(query: string): GuideEntry[] {
  const words = normalize(query).split(/\s+/);
  return payrollGuide.filter(({ title, keywords }) => {
    const searchable = normalize(`${title} ${keywords}`);
    return words.every((word) => searchable.includes(word));
  });
}

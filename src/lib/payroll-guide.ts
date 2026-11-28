import { withBase } from './url';

export type PayrollGuideId =
  'inss' | 'irrf' | 'vale-transporte' | 'vale-alimentacao' | 'faltas' | 'pensao';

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

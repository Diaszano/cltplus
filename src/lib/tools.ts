import { withBase } from './url';

export type IconName =
  | 'wallet'
  | 'sun'
  | 'calendarClock'
  | 'calendarCheck'
  | 'gift'
  | 'clock'
  | 'fileText'
  | 'lock'
  | 'bulb'
  | 'plus'
  | 'chevronRight'
  | 'chevronDown'
  | 'arrowLeft'
  | 'moon'
  | 'settings'
  | 'github'
  | 'alert';

export type ToolKey =
  | 'salario-liquido'
  | 'comparar-propostas'
  | 'decimo-terceiro'
  | 'ferias'
  | 'salario-mes-ferias'
  | 'melhor-data-ferias'
  | 'hora-extra'
  | 'valor-hora'
  | 'rescisao';

export type ToolGroup = 'salario' | 'ferias' | 'saida';

export const toolGroups: { id: ToolGroup; label: string }[] = [
  { id: 'salario', label: 'Salário e adicionais' },
  { id: 'ferias', label: 'Férias e calendário' },
  { id: 'saida', label: 'Saída da empresa' },
];

export const tools: {
  href: string;
  title: string;
  nav: string;
  text: string;
  icon: IconName;
  key: ToolKey;
  group: ToolGroup;
}[] = [
  {
    key: 'salario-liquido',
    href: withBase('/salario-liquido'),
    title: 'Salário líquido',
    nav: 'Salário líquido',
    text: 'Quanto sobra depois de INSS, IR e outros descontos.',
    icon: 'wallet',
    group: 'salario',
  },
  {
    key: 'comparar-propostas',
    href: withBase('/comparar-propostas'),
    title: 'Comparar propostas CLT e PJ',
    nav: 'Comparar propostas',
    text: 'Compare propostas e encontre a remuneração equivalente entre CLT e PJ.',
    icon: 'wallet',
    group: 'salario',
  },
  {
    key: 'decimo-terceiro',
    href: withBase('/decimo-terceiro'),
    title: '13º salário',
    nav: '13º salário',
    text: '1ª e 2ª parcela com INSS, IR e avos proporcionais.',
    icon: 'gift',
    group: 'salario',
  },
  {
    key: 'hora-extra',
    href: withBase('/hora-extra'),
    title: 'Hora extra',
    nav: 'Hora extra',
    text: '50%, 100%, noturna, reflexo no DSR e impacto no INSS e IR.',
    icon: 'clock',
    group: 'salario',
  },
  {
    key: 'valor-hora',
    href: withBase('/valor-hora'),
    title: 'Valor da hora trabalhada',
    nav: 'Valor da hora',
    text: 'Quanto vale sua hora bruta, líquida, seu dia de trabalho e a hora extra.',
    icon: 'clock',
    group: 'salario',
  },
  {
    key: 'ferias',
    href: withBase('/ferias'),
    title: 'Valor das férias',
    nav: 'Férias',
    text: 'Férias + 1/3, com ou sem vender dias.',
    icon: 'sun',
    group: 'ferias',
  },
  {
    key: 'salario-mes-ferias',
    href: withBase('/salario-mes-ferias'),
    title: 'Salário no mês das férias',
    nav: 'Mês das férias',
    text: 'Quanto e quando cai na conta antes e depois das férias.',
    icon: 'calendarClock',
    group: 'ferias',
  },
  {
    key: 'melhor-data-ferias',
    href: withBase('/melhor-data-ferias'),
    title: 'Melhor data para férias',
    nav: 'Melhor data',
    text: 'Junte feriados da sua cidade e fins de semana para descansar mais.',
    icon: 'calendarCheck',
    group: 'ferias',
  },
  {
    key: 'rescisao',
    href: withBase('/rescisao'),
    title: 'Rescisão',
    nav: 'Rescisão',
    text: 'Saldo de salário, aviso prévio, férias, 13º proporcional e FGTS.',
    icon: 'fileText',
    group: 'saida',
  },
];

import { withBase } from './url';

export type IconName =
  | 'wallet'
  | 'sun'
  | 'calendarClock'
  | 'calendarCheck'
  | 'lock'
  | 'bulb'
  | 'plus'
  | 'chevronRight'
  | 'chevronDown'
  | 'arrowLeft'
  | 'moon'
  | 'alert';

export const tools: {
  href: string;
  title: string;
  nav: string;
  text: string;
  icon: IconName;
  key: string;
}[] = [
  {
    key: 'salario-liquido',
    href: withBase('/salario-liquido'),
    title: 'Salário líquido',
    nav: 'Salário líquido',
    text: 'Quanto sobra depois de INSS, IR e outros descontos.',
    icon: 'wallet',
  },
  {
    key: 'ferias',
    href: withBase('/ferias'),
    title: 'Valor das férias',
    nav: 'Férias',
    text: 'Férias + 1/3, com ou sem vender dias.',
    icon: 'sun',
  },
  {
    key: 'salario-mes-ferias',
    href: withBase('/salario-mes-ferias'),
    title: 'Salário no mês das férias',
    nav: 'Mês das férias',
    text: 'Quanto e quando cai na conta antes e depois das férias.',
    icon: 'calendarClock',
  },
  {
    key: 'melhor-data-ferias',
    href: withBase('/melhor-data-ferias'),
    title: 'Melhor data para férias',
    nav: 'Melhor data',
    text: 'Junte feriados de BH e fins de semana para descansar mais.',
    icon: 'calendarCheck',
  },
];

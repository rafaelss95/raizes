import { CalendarDevice } from '#source/client/calendar/calendar-device';

export const calendarTexts = {
  add: 'Pôr aniversários no meu calendário',
  apple: 'Pôr no calendário',
  computerLink: 'Mandar para o computador',
  copied: 'Link copiado.',
  copy: 'Copiar link',
  copyFailed: 'Não foi possível copiar agora. Tente de novo.',
  devices: 'Onde você quer ver os aniversários',
  google: 'Google Agenda',
  loading: 'Preparando o seu link…',
  mac: 'Calendário do Mac',
  memories: 'Incluir quem já faleceu',
  memoriesHint: 'Mostra o dia em que a pessoa nasceu e o dia em que faleceu.',
  memoriesOff: 'O calendário fica só com os aniversários.',
  memoriesOn: 'O calendário também vai mostrar quem já faleceu.',
  notes: [
    'Atualiza sozinho quando alguém entra na árvore ou falece. Pode levar um dia ou mais para aparecer.',
    'De quem está vivo, aparecem só o nome e o dia.',
    'O link é só seu. Quem tiver o link vê essas datas sem entrar no site.',
  ],
  outlook: 'Outlook',
  retry: 'Tentar de novo',
  title: 'Aniversários no calendário',
};
export const calendarDeviceTexts = {
  [CalendarDevice.ANDROID]: 'Android',
  [CalendarDevice.COMPUTER]: 'Computador',
  [CalendarDevice.IPHONE]: 'iPhone',
} satisfies Record<CalendarDevice, string>;
export const calendarSteps = {
  [CalendarDevice.ANDROID]: [
    'O Google Agenda só aceita calendário novo pelo computador. É uma vez só. Mande esta tela para lá.',
    'No computador, toque em "Google Agenda" e confirme.',
    'Os aniversários aparecem no Google Agenda do celular.',
  ],
  [CalendarDevice.COMPUTER]: [
    'Escolha o seu calendário.',
    'Confirme na página que abrir.',
    'Os aniversários aparecem no computador e no celular que usam a mesma conta.',
  ],
  [CalendarDevice.IPHONE]: [
    'Toque em "Pôr no calendário".',
    'O iPhone pergunta se você quer assinar. Confirme.',
    'Os aniversários aparecem no app Calendário.',
  ],
} satisfies Record<CalendarDevice, ReadonlyArray<string>>;

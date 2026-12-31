import { countedText } from '@rafaelss95/toolkit/counted-text';
import { monthNameOf } from '#source/client/texts/birthdays-texts';

export const weekSummaryTexts = {
  added: 'Entrou na árvore',
  approved: 'Aprovada, falta colocar na árvore',
  broken: 'Quebrou no site',
  empty: 'Semana tranquila',
  emptyHint: 'Nada entrou na árvore, nada quebrou e ninguém espera a sua resposta.',
  noneAdded: 'Nada entrou na árvore nesta semana.',
  noneBroken: 'Nada quebrou nesta semana.',
  noneWaiting: 'Ninguém espera a sua resposta.',
  pending: 'Falta conferir',
  strange: 'Parece estranho na árvore',
  waiting: 'Espera você',
};

export function otherRowsText(count: number): string {
  return `Mostrar ${countedText(count, 'outra', 'outras')}`;
}

export function waitingTitle(authorName: string, subject: string): string {
  return [authorName, subject].filter((part) => part.length > 0).join(': ');
}

export function weekText(start: Date, end: Date): string {
  return `De ${dayText(start)} a ${dayText(end)}`;
}

function dayText(day: Date): string {
  return `${String(day.getDate())} de ${monthNameOf(day.getMonth() + 1)}`;
}

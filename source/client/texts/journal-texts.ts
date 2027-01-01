import { InquiryStepKind, SearchOutcome } from '#source/client/family/family-types';
import { InquiryStatus } from '#source/client/journal/inquiry-status';

const LANGUAGE = 'pt-BR';
const WEEK_IN_DAYS = 7;
export const journalTexts = {
  contact: 'Contato',
  cost: 'Custo',
  emptyInquiries: 'Nenhum pedido feito.',
  emptyInquiriesHint: 'Pedidos a arquivos e cartórios aparecem aqui, com a resposta de cada um.',
  emptyJournal: 'O diário ainda está em branco.',
  emptyJournalHint: 'Cada busca feita aparece aqui, também quando não acha nada.',
  events: 'O que aconteceu',
  expected: 'O que se espera',
  loading: 'Abrindo as anotações da pesquisa',
  loadingHint: 'É rapidinho.',
  names: 'Nomes',
  nextStep: 'Próximo passo',
  now: 'Agora',
  people: 'Pessoas',
  searched: 'Onde já se procurou',
  seeSource: 'Ver onde está',
  summary: 'Resumo',
  tabInquiries: 'Pedidos',
  tabJournal: 'Diário',
  years: 'Anos',
};
export const outcomeTexts = {
  [SearchOutcome.ASKED]: 'Pedido',
  [SearchOutcome.CLUE]: 'Pista',
  [SearchOutcome.DISCARDED]: 'Descartado',
  [SearchOutcome.EMPTY]: 'Nada',
  [SearchOutcome.FOUND]: 'Achou',
} satisfies Record<SearchOutcome, string>;
export const untitledTexts = {
  ...outcomeTexts,
  [SearchOutcome.ASKED]: 'Pedido ao agente',
} satisfies Record<SearchOutcome, string>;
export const statusTexts = {
  [InquiryStatus.ANSWER]: 'Precisa de resposta nossa',
  [InquiryStatus.CLOSED]: 'Encerrados',
  [InquiryStatus.IDEA]: 'Para decidir se vale pedir',
  [InquiryStatus.WAITING]: 'Esperando resposta',
} satisfies Record<InquiryStatus, string>;
export const stepTexts = {
  [InquiryStepKind.ANSWERED]: 'Responderam',
  [InquiryStepKind.FOUND]: 'Acharam',
  [InquiryStepKind.NOT_FOUND]: 'Não acharam',
  [InquiryStepKind.RECEIVED]: 'Confirmaram',
  [InquiryStepKind.REFUSED]: 'Recusaram',
  [InquiryStepKind.RETURNED]: 'Não chegou',
  [InquiryStepKind.SENT]: 'Pedido enviado',
} satisfies Record<InquiryStepKind, string>;
export const closedTexts = {
  [InquiryStepKind.ANSWERED]: 'Respondido',
  [InquiryStepKind.FOUND]: 'Achou',
  [InquiryStepKind.NOT_FOUND]: 'Nada',
  [InquiryStepKind.RECEIVED]: 'Confirmado',
  [InquiryStepKind.REFUSED]: 'Recusado',
  [InquiryStepKind.RETURNED]: 'Não chegou',
  [InquiryStepKind.SENT]: 'Enviado',
} satisfies Record<InquiryStepKind, string>;

export function agentRequestsText(count: number): string {
  return `${String(count)} ${count === 1 ? 'pedido ao agente' : 'pedidos ao agente'}`;
}

export function dayText(day: Date, dayCount: number): string {
  const text = day.toLocaleDateString(LANGUAGE, {
    day: 'numeric',
    month: 'long',
    ...(dayCount > WEEK_IN_DAYS && { year: 'numeric' }),
  });
  switch (dayCount) {
    case 0:
      return `Hoje, ${text}`;
    case 1:
      return `Ontem, ${text}`;
  }
  return text;
}

export function emptyPlacesText(count: number): string {
  return `${String(count)} ${count === 1 ? 'lugar sem resultado' : 'lugares sem resultado'}`;
}

export function moreText(count: number): string {
  return `Mais ${String(count)}`;
}

export function sentText(count: number): string {
  return `${String(count)} ${count === 1 ? 'pedido enviado' : 'pedidos enviados'}`;
}

export function shortDayText(day: Date): string {
  return day.toLocaleDateString(LANGUAGE, { dateStyle: 'short' });
}

export function waitingText(dayCount: number): string {
  return dayCount === 0
    ? 'desde hoje'
    : `há ${String(dayCount)} ${dayCount === 1 ? 'dia' : 'dias'}`;
}

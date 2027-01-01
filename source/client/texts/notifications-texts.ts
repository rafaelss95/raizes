import { countedText } from '@rafaelss95/toolkit/counted-text';
import { NotificationKind } from '#source/infrastructure/wire-format';

const MAXIMUM_BADGE_COUNT = 99;
export const notificationsTexts = {
  emailOff: 'Você não recebe mais o resumo por e-mail.',
  emailOn: 'Você vai receber o resumo por e-mail quando houver novidade.',
  emailTested: 'Teste enviado para o seu e-mail.',
  empty: 'Nenhuma notificação ainda.',
  emptyHint: 'As novidades da árvore e as respostas às suas sugestões aparecem aqui.',
  loading: 'Carregando…',
  readFailure: 'Não foi possível salvar agora. Tente novamente em instantes.',
  today: 'Hoje',
  weekSummary: 'O resumo da semana chegou',
  weekSummaryDetail: 'O que entrou na árvore e o que espera você.',
};

export function bellText(unreadCount: number): string {
  return unreadCount === 0
    ? 'Notificações'
    : `Notificações, ${String(unreadCount)} ${unreadCount === 1 ? 'não lida' : 'não lidas'}`;
}

export function notificationTitle(kind: NotificationKind, authorName: string): string {
  switch (kind) {
    case NotificationKind.ADDED:
      return 'Sua sugestão entrou na árvore';
    case NotificationKind.APPROVED:
      return 'Sua sugestão foi aprovada';
    case NotificationKind.BACKUP:
      return 'Falta uma cópia de segurança recente';
    case NotificationKind.FAILURE:
      return 'Algo quebrou';
    case NotificationKind.QUESTION:
      return 'Uma pergunta sobre a sua sugestão';
    case NotificationKind.REFUSED:
      return 'Sua sugestão foi recusada';
    case NotificationKind.REPLY:
      return `${authorName} respondeu à pergunta`;
    case NotificationKind.SUGGESTION:
      return `${authorName} enviou uma sugestão`;
  }
}

export function treeAlertsText(count: number): string {
  return `${countedText(count, 'coisa', 'coisas')} para conferir na árvore`;
}

export function readButtonText(isRead: boolean, title: string): string {
  return isRead ? `Marcar como não lida: ${title}` : `Marcar como lida: ${title}`;
}

export function unreadBadgeText(unreadCount: number): string {
  return unreadCount > MAXIMUM_BADGE_COUNT
    ? `${String(MAXIMUM_BADGE_COUNT)}+`
    : String(unreadCount);
}

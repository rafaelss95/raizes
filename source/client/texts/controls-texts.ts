import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { LinkLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

const MAXIMUM_BADGE_COUNT = 99;
export const controlsCopy = {
  allBranches: 'Todos',
  filters: 'Filtros',
  nobodyFound: 'Nenhuma pessoa encontrada.',
  personSearch: 'Buscar pessoa',
  personSearchInList: 'Buscar pessoa na lista',
  searchShortcut: (isApple: boolean): string => (isApple ? '⌘ K' : 'Ctrl K'),
};
export const fullScreenCopy = { enter: 'Tela cheia', leave: 'Sair da tela cheia' };
export const adminMenuTexts = {
  access: 'Acesso ao sistema',
  alerts: 'Avisos da árvore',
  back: 'Voltar ao menu',
  history: 'Histórico da árvore',
  maintenance: 'Manutenção',
  reviewDocument: 'Conferir documento',
  suggestions: 'Sugestões recebidas',
  title: 'Administração',
  weekSummary: 'Resumo da semana',
};
export const menuCopy = { close: 'Fechar menu', open: 'Menu' };
export const noticeTexts = { undo: 'Desfazer' };

export function attentionText(count: number): string {
  return countedText(count, 'aviso novo', 'avisos novos');
}

export function activeFiltersText(filterCount: number): string {
  if (filterCount === 0) {
    return controlsCopy.filters;
  }
  const filters = filterCount === 1 ? 'filtro ativo' : 'filtros ativos';
  return `Filtros, ${String(filterCount)} ${filters}`;
}

export function confirmationsText(levels: ReadonlyArray<LinkLevel>): string {
  const text = listedText(levels.map((level) => confidenceTexts.shortLevels[level].toLowerCase()));
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export const reachTexts = {
  unplaced: (name: string): string =>
    `${name} não tem cartão neste modo. Veja em Família ou Gerações.`,
  viewingAs: (rootName: string, name: string): string =>
    `Vendo como ${rootName} para mostrar ${name}.`,
  widened: (name: string): string => `Alcance ampliado para mostrar ${name}.`,
};

export function unreadBadgeText(unreadCount: number): string {
  return unreadCount > MAXIMUM_BADGE_COUNT
    ? `${String(MAXIMUM_BADGE_COUNT)}+`
    : String(unreadCount);
}

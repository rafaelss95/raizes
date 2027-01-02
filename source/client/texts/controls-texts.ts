import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { LinkLevel } from '#source/client/family/link-level';
import { isWeakLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

const CONFIRMED_COUNT = 2;
const MAXIMUM_BADGE_COUNT = 99;
const MAXIMUM_NAMED_CHOICE_COUNT = 2;
export const controlsCopy = {
  allBranches: 'Todos',
  clearFilters: 'Limpar filtros',
  filters: 'Filtros',
  nobodyFound: 'Nenhuma pessoa encontrada.',
  nobodyMatches: 'Ninguém combina com estes filtros.',
  nothingFound: 'Nada encontrado.',
  onlyThis: 'Só este',
  optionSearch: 'Buscar na lista',
  personSearch: 'Buscar pessoa',
  personSearchInList: 'Buscar pessoa na lista',
  searchShortcut: (isApple: boolean): string => (isApple ? '⌘ K' : 'Ctrl K'),
};
export const fullScreenCopy = { enter: 'Tela cheia', leave: 'Sair da tela cheia' };
export const adminMenuTexts = {
  access: 'Acesso ao sistema',
  addGuest: 'Adicionar visitante',
  alerts: 'Avisos',
  back: 'Voltar ao menu',
  history: 'Histórico',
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

export function chosenText(
  options: ReadonlyArray<ChoiceText>,
  chosen: ReadonlyArray<string> | null,
): string {
  if (chosen == null) {
    return controlsCopy.allBranches;
  }
  return chosen.length <= MAXIMUM_NAMED_CHOICE_COUNT
    ? listedText(options.flatMap(({ text, value }) => (chosen.includes(value) ? [text] : [])))
    : `${String(chosen.length)} de ${String(options.length)}`;
}

export function confirmationsText(levels: ReadonlyArray<LinkLevel>): string {
  if (levels.length === CONFIRMED_COUNT && levels.every((level) => !isWeakLevel(level))) {
    return 'Confirmados';
  }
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

type ChoiceText = { text: string; value: string };

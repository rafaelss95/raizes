import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { LinkLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

export const controlsCopy = {
  allBranches: 'Todos',
  filters: 'Filtros',
  nobodyFound: 'Nenhuma pessoa encontrada.',
  personSearch: 'Buscar pessoa',
  personSearchInList: 'Buscar pessoa na lista',
  searchShortcut: (isApple: boolean): string => (isApple ? '⌘ K' : 'Ctrl K'),
};
export const fullScreenCopy = { enter: 'Tela cheia', leave: 'Sair da tela cheia' };
export const adminMenuTexts = { back: 'Voltar ao menu', title: 'Administração' };
export const menuCopy = { close: 'Fechar menu', open: 'Menu' };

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

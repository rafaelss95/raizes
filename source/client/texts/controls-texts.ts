export const controlsCopy = {
  allBranches: 'Todos',
  emptySearch: 'Nenhuma pessoa encontrada',
  emptySearchHint: 'Tente outro nome ou sobrenome.',
  filters: 'Filtros',
  nobodyFound: 'Nenhuma pessoa encontrada.',
  personSearch: 'Buscar pessoa',
  personSearchInList: 'Buscar pessoa na lista',
  searchShortcut: (isApple: boolean): string => (isApple ? '⌘ K' : 'Ctrl K'),
};
export const fullScreenCopy = { enter: 'Tela cheia', leave: 'Sair da tela cheia' };
export const menuCopy = { close: 'Fechar menu', open: 'Menu' };
export const themeCopy = {
  changeToDark: 'Mudar para tema escuro',
  changeToLight: 'Mudar para tema claro',
  dark: 'Tema escuro',
  light: 'Tema claro',
};

export function activeFiltersText(filterCount: number): string {
  if (filterCount === 0) {
    return controlsCopy.filters;
  }
  const filters = filterCount === 1 ? 'filtro ativo' : 'filtros ativos';
  return `Filtros, ${String(filterCount)} ${filters}`;
}

export const reachTexts = {
  viewingAs: (rootName: string, name: string): string =>
    `Vendo como ${rootName} para mostrar ${name}.`,
  widened: (name: string): string => `Alcance ampliado para mostrar ${name}.`,
};

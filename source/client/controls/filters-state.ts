import { Store } from '#source/client/app/store';

export const filtersState = new Store<FiltersState>(newFilters());

export function changeFilters(changes: Partial<FiltersState>): void {
  filtersState.change({ ...filtersState.current(), ...changes });
}

export function newFilters(): FiltersState {
  return { closeCount: 0, filterCount: 0, hasTraits: false, isAsOpened: false, isOpen: false };
}

type FiltersState = {
  closeCount: number;
  filterCount: number;
  hasTraits: boolean;
  isAsOpened: boolean;
  isOpen: boolean;
};

import { Store } from '#source/client/app/store';

export const filtersState = new Store<FiltersState>(newFilters());

export function changeFilters(changes: Partial<FiltersState>): void {
  filtersState.change({ ...filtersState.current(), ...changes });
}

export function newFilters(): FiltersState {
  return { filterCount: 0, isAsOpened: false, isOpen: false, wasOpened: false };
}

type FiltersState = {
  filterCount: number;
  isAsOpened: boolean;
  isOpen: boolean;
  wasOpened: boolean;
};

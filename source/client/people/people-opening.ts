import type { FilterField } from '#source/client/controls/filter-panel';
import type { PeopleFilter } from '#source/client/people/people-filter';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { peopleFields } from '#source/client/people/people-fields';
import { everyone, filterFrom, filterValue } from '#source/client/people/people-filter';

export const peopleOpening = new Store<PeopleOpening>({
  fields: [],
  filter: everyone,
  openingNumber: 0,
  searchText: '',
});

export function clearPeople(): void {
  drawFilters(everyone, '');
}

export function hasWholeList({ filter, searchText }: PeopleOpening): boolean {
  return (
    searchText.trim().length === 0 && Object.values(filter).every((choices) => choices == null)
  );
}

export function returnToFilter(): void {
  const { filter, searchText } = peopleOpening.current();
  drawFilters(filter, searchText);
}

export function searchPeople(searchText: string): void {
  peopleOpening.change({ ...peopleOpening.current(), searchText });
}

export function startOpening(value: string): string {
  const filter = filterFrom(value);
  prepareFields(filter, '');
  return filterValue(filter);
}

function changeFilter(changes: Partial<PeopleFilter>): void {
  const opening = peopleOpening.current();
  showFilter({ ...opening, filter: { ...opening.filter, ...changes } });
}

function drawFilters(filter: PeopleFilter, searchText: string): void {
  prepareFields(filter, searchText);
  showFilter(peopleOpening.current());
}

function prepareFields(filter: PeopleFilter, searchText: string): void {
  const openingNumber = peopleOpening.current().openingNumber + 1;
  peopleOpening.change({ fields: [], filter, openingNumber, searchText });
  const fields = peopleFields(() => peopleOpening.current().filter, changeFilter);
  peopleOpening.change({ fields, filter, openingNumber, searchText });
}

function showFilter(opening: PeopleOpening): void {
  peopleOpening.change(opening);
  openedWindow(WindowName.PEOPLE, filterValue(opening.filter));
}

type PeopleOpening = {
  fields: ReadonlyArray<FilterField>;
  filter: PeopleFilter;
  openingNumber: number;
  searchText: string;
};

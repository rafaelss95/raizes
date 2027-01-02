import type { PeopleFilter } from '#source/client/people/people-filter';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { currentViewerId } from '#source/client/app/viewer';
import { pressedButton } from '#source/client/controls/elements';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { elementOf } from '#source/client/page/dom';
import { peopleFields } from '#source/client/people/people-fields';
import {
  everyone,
  filterFrom,
  filterValue,
  peopleMatching,
} from '#source/client/people/people-filter';
import { peopleList } from '#source/client/people/people-markup';
import { kinshipSheet, peopleSheet } from '#source/client/people/people-sheets';
import { listenToPhotoFile } from '#source/client/photos/photo-file';
import { peopleCountText } from '#source/client/texts/people-texts';
import { GrowingList } from '#source/client/windows/growing-list';
import { closeSheet, showSheet, startSheet, takePlaceOf } from '#source/client/windows/sheet';

const shown: ShownPeople = { filter: everyone };
const list = new GrowingList(() => elementOf('people-body', HTMLElement));
const panel = new FilterPanel('people-filters', () =>
  peopleFields(
    () => shown.filter,
    (changes) => showFilter({ ...shown.filter, ...changes }),
  ),
);

export function startPeople(): void {
  const windowElement = elementOf(peopleSheet.element, HTMLElement);
  registerPageActions({ openPeople, returnToPeople });
  startSheet(peopleSheet, openPeople);
  searchField().addEventListener('input', showPeople);
  elementOf('kinship-opener', HTMLElement).addEventListener('click', () =>
    pageAction('openKinship')(null),
  );
  listenToPhotoFile(windowElement, (file) => {
    const id = currentViewerId();
    if (id != null) {
      closeSheet(peopleSheet);
      pageAction('changePhoto')(id, file);
    }
  });
  windowElement.addEventListener('click', (event) => {
    const button = pressedButton(event);
    if (button != null) {
      pressButton(button);
    }
  });
}

function hasFilter(filter: PeopleFilter): boolean {
  return Object.values(filter).some((choices) => choices != null);
}

function openPeople(value = ''): void {
  searchField().value = '';
  drawFilters(filterFrom(value));
}

function drawFilters(filter: PeopleFilter): void {
  takePlaceOf(peopleSheet, kinshipSheet);
  shown.filter = filter;
  panel.draw();
  showFilter(filter);
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { clearFilters, person } = dataset;
  if (clearFilters != null) {
    searchField().value = '';
    drawFilters(everyone);
  } else if (person != null) {
    closeSheet(peopleSheet);
    pageAction('openPerson')(person);
    pageAction('selectPerson')(person);
  }
}

function returnToPeople(): void {
  drawFilters(shown.filter);
}

function searchField(): HTMLInputElement {
  return elementOf('people-search', HTMLInputElement);
}

function showFilter(filter: PeopleFilter): void {
  shown.filter = filter;
  panel.sync();
  showSheet(peopleSheet, filterValue(filter));
  showPeople();
}

function showPeople(): void {
  const searchText = searchField().value.trim();
  const isWhole = !hasFilter(shown.filter) && searchText.length === 0;
  const people = peopleMatching(shown.filter, searchText);
  list.draw(peopleList(people, isWhole));
  elementOf('people-body', HTMLElement).scrollTop = 0;
  elementOf('people-count', HTMLElement).textContent = peopleCountText(people.length);
  elementOf('people-clear', HTMLElement).hidden = isWhole;
}

type ShownPeople = { filter: PeopleFilter };

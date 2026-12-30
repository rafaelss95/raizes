import type { PeopleFilter } from '#source/client/people/people-filter';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { closeSelects, enhanceSelect } from '#source/client/controls/select-menu';
import { closeSheet, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { elementOf } from '#source/client/page/dom';
import {
  everyone,
  filterFrom,
  filterValue,
  peopleMatching,
} from '#source/client/people/people-filter';
import { peopleFiltersHtml, peopleListHtml } from '#source/client/people/people-markup';
import { peopleCountText } from '#source/client/texts/people-texts';

const sheet = { element: 'people-modal', name: WindowName.PEOPLE };
const shown: ShownPeople = { filter: everyone };

export function startPeople(): void {
  const dialog = elementOf(sheet.element, HTMLElement);
  registerPageActions({ openPeople });
  startSheet(sheet, openPeople);
  searchField().addEventListener('input', showPeople);
  dialog.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement) {
      showFilter(chosenFilter());
    }
  });
  dialog.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null) {
      pressButton(button);
    }
  });
}

function chosenFilter(): PeopleFilter {
  const selects = filtersElement().querySelectorAll('select');
  return filterFrom([...selects].map(({ value }) => value).join(VALUE_SEPARATOR));
}

function filtersElement(): HTMLElement {
  return elementOf('people-filters', HTMLElement);
}

function openPeople(value = ''): void {
  searchField().value = '';
  drawFilters(filterFrom(value));
}

function closestFilter(select: HTMLSelectElement): HTMLElement | null {
  return select.closest<HTMLElement>('[data-filtered]');
}

function drawFilters(filter: PeopleFilter): void {
  closeSelects();
  filtersElement().innerHTML = peopleFiltersHtml(filter);
  for (const select of filtersElement().querySelectorAll('select')) {
    enhanceSelect(select, false);
  }
  showFilter(filter);
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { clearFilters, person, photoOf } = dataset;
  if (clearFilters != null) {
    searchField().value = '';
    drawFilters(everyone);
  } else if (person != null) {
    closeSheet(sheet);
    pageAction('openPerson')(person);
    pageAction('selectPerson')(person);
  } else if (photoOf != null) {
    closeSheet(sheet);
    pageAction('openPhoto')(photoOf);
  }
}

function searchField(): HTMLInputElement {
  return elementOf('people-search', HTMLInputElement);
}

function showFilter(filter: PeopleFilter): void {
  shown.filter = filter;
  for (const select of filtersElement().querySelectorAll('select')) {
    const field = closestFilter(select);
    if (field != null) {
      field.dataset.filtered = String(select.value.length > 0);
    }
  }
  showSheet(sheet, filterValue(filter));
  showPeople();
}

function showPeople(): void {
  const body = elementOf('people-body', HTMLElement);
  const searchText = searchField().value.trim();
  const isWhole = filterValue(shown.filter).length === 0 && searchText.length === 0;
  const people = peopleMatching(shown.filter, searchText);
  body.innerHTML = peopleListHtml(people, isWhole);
  body.scrollTop = 0;
  elementOf('people-count', HTMLElement).textContent = peopleCountText(people.length);
  elementOf('people-clear', HTMLElement).hidden = isWhole;
}

type ShownPeople = { filter: PeopleFilter };

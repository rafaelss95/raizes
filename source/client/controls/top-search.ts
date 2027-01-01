import type { Person } from '#source/client/family/family-types';
import type { Sheet } from '#source/client/windows/sheet';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { closestElement } from '#source/client/controls/elements';
import { searchHits } from '#source/client/controls/search-hits';
import { family } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { comparePeople } from '#source/client/family/people-list';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { GrowingList } from '#source/client/windows/growing-list';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/windows/sheet';

const APPLE_PATTERN = /Mac|iPad|iPhone/u;
const EDITABLE_SELECTOR = 'input, select, textarea, [contenteditable]';
const RESULT_SELECTOR = '.search-result';
const SHORTCUT_LETTER = 'k';
const SHORTCUT_SLASH = '/';
const sheet: Sheet = { element: 'search-modal', name: WindowName.SEARCH };
const people = new GrowingList(resultList, () => elementOf('search-people', HTMLElement));
const choice = { index: 0 };

export function startHeaderSize(): void {
  publishHeaderBottom();
  addEventListener('resize', publishHeaderBottom);
}

export function startTopSearch(): void {
  const field = searchField();
  const clear = elementOf('search-clear', HTMLElement);
  startSheet(sheet, openSearch);
  for (const name of ['search-button', 'search-trigger']) {
    elementOf(name, HTMLElement).addEventListener('click', openSearch);
  }
  elementOf('search-shortcut', HTMLElement).textContent = controlsCopy.searchShortcut(
    APPLE_PATTERN.test(navigator.userAgent),
  );
  field.addEventListener('input', drawResults);
  field.addEventListener('keydown', answerSearchKey);
  resultList().addEventListener('keydown', answerSearchKey);
  elementOf('search-jump-documents', HTMLElement).addEventListener('click', () =>
    people.drawEverything(),
  );
  clear.addEventListener('click', () => {
    field.value = '';
    drawResults();
    field.focus();
  });
  resultList().addEventListener('click', (event) => {
    const result = closestElement(event, RESULT_SELECTOR);
    result?.focus({ preventScroll: true });
    const id = result?.dataset.result;
    if (id != null) {
      openResult(id);
    }
  });
  document.addEventListener('keydown', answerShortcut);
}

function answerSearchKey(event: KeyboardEvent): void {
  const results = resultButtons();
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      chooseResult((choice.index + 1) % Math.max(1, results.length));
      break;
    case 'ArrowUp':
      event.preventDefault();
      chooseResult((choice.index - 1 + results.length) % Math.max(1, results.length));
      break;
    case 'Enter':
      event.preventDefault();
      results.at(choice.index)?.click();
      break;
  }
}

function answerShortcut(event: KeyboardEvent): void {
  const { ctrlKey, key, metaKey, target } = event;
  const isLetter = (ctrlKey || metaKey) && key.toLowerCase() === SHORTCUT_LETTER;
  const isTyping = target instanceof Element && target.closest(EDITABLE_SELECTOR) != null;
  if ((isLetter || (key === SHORTCUT_SLASH && !isTyping)) && openWindows().size === 0) {
    event.preventDefault();
    openSearch();
  }
}

function chooseResult(index: number): void {
  choice.index = index;
  const results = resultButtons();
  for (const [position, result] of results.entries()) {
    result.setAttribute('aria-selected', String(position === index));
  }
  const chosen = results.at(index);
  searchField().setAttribute('aria-activedescendant', chosen?.id ?? '');
  chosen?.scrollIntoView({ block: 'nearest' });
}

function drawResults(): void {
  const field = searchField();
  const searchText = field.value.trim();
  const listed = family().people.filter(({ isPlaceholder }) => isPlaceholder !== true);
  const found =
    searchText.length === 0 ? listed.toSorted(comparePeople) : searchHits(listed, searchText);
  elementOf('search-clear', HTMLElement).hidden = field.value.length === 0;
  people.draw([
    {
      closing: '</div>',
      opening: '<div data-rows>',
      rows: found.map((person, index) => (): string => resultHtml(person, index)),
    },
  ]);
  pageAction('showFoundDocuments')(searchText, found.length);
  resultList().scrollTop = 0;
  chooseResult(0);
}

function openResult(id: string): void {
  closeSheet(sheet);
  pageAction('openPerson')(id);
  pageAction('updateFiltersBadge')();
}

function openSearch(): void {
  if (isSheetOpen(sheet)) {
    return;
  }
  const field = searchField();
  field.value = '';
  showSheet(sheet);
  drawResults();
  field.focus({ preventScroll: true });
}

function publishHeaderBottom(): void {
  const { bottom } = elementOf('page-header', HTMLElement).getBoundingClientRect();
  document.documentElement.style.setProperty('--header-bottom', `${String(Math.round(bottom))}px`);
}

function resultHtml({ id, name }: Person, index: number): string {
  const kinship = kinshipWithName(viewState.rootId, id);
  const kinshipHtml =
    kinship.length === 0
      ? ''
      : `<small class="search-result-kinship">${escapedHtml(kinship)}</small>`;
  return `<button aria-selected="${String(index === choice.index)}" class="search-result" data-result="${id}" id="search-result-${String(index)}" role="option" tabindex="-1" type="button"><span>${escapedHtml(name)}</span>${kinshipHtml}</button>`;
}

function resultButtons(): ReadonlyArray<HTMLElement> {
  return [...resultList().querySelectorAll<HTMLElement>(RESULT_SELECTOR)];
}

function resultList(): HTMLElement {
  return elementOf('search-results', HTMLElement);
}

function searchField(): HTMLInputElement {
  return elementOf('search', HTMLInputElement);
}

import type { Sheet } from '#source/client/dialogs/sheet';
import type { Person } from '#source/client/family/family-types';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { searchHits } from '#source/client/controls/search-hits';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { family } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { comparePeople } from '#source/client/family/people-list';
import { elementOf } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';

const APPLE_PATTERN = /Mac|iPad|iPhone/u;
const EDITABLE_SELECTOR = 'input, select, textarea, [contenteditable]';
const SHORTCUT_LETTER = 'k';
const SHORTCUT_SLASH = '/';
const sheet: Sheet = { element: 'search-modal', name: WindowName.SEARCH };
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
  clear.addEventListener('click', () => {
    field.value = '';
    drawResults();
    field.focus();
  });
  resultList().addEventListener('click', ({ target }) => {
    const id = target instanceof Element ? resultId(target.closest('[data-result]')) : null;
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
    case 'Enter': {
      event.preventDefault();
      const id = resultId(results.at(choice.index) ?? null);
      if (id != null) {
        openResult(id);
      }
      break;
    }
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
  const people = family().people.filter(({ isPlaceholder }) => isPlaceholder !== true);
  const found =
    searchText.length === 0 ? people.toSorted(comparePeople) : searchHits(people, searchText);
  elementOf('search-clear', HTMLElement).hidden = field.value.length === 0;
  const list = resultList();
  if (found.length === 0) {
    list.innerHTML = emptyListHtml({
      drawing: EmptyDrawing.LENS,
      hint: controlsCopy.emptySearchHint,
      title: controlsCopy.emptySearch,
    });
  } else {
    list.replaceChildren(...found.map((person, index) => resultButton(person, index)));
  }
  list.scrollTop = 0;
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

function resultButton({ id, name }: Person, index: number): HTMLElement {
  const button = document.createElement('button');
  button.className = 'search-result';
  button.dataset.result = id;
  button.id = `search-result-${String(index)}`;
  button.tabIndex = -1;
  button.type = 'button';
  button.setAttribute('role', 'option');
  const nameText = document.createElement('span');
  nameText.textContent = name;
  button.append(nameText);
  const kinship = kinshipWithName(viewState.rootId, id);
  if (kinship.length > 0) {
    const kinshipText = document.createElement('small');
    kinshipText.className = 'search-result-kinship';
    kinshipText.textContent = kinship;
    button.append(kinshipText);
  }
  return button;
}

function resultButtons(): ReadonlyArray<HTMLElement> {
  return [...resultList().querySelectorAll<HTMLElement>('[data-result]')];
}

function resultId(result: Element | null): string | null {
  return result instanceof HTMLElement ? (result.dataset.result ?? null) : null;
}

function resultList(): HTMLElement {
  return elementOf('search-results', HTMLElement);
}

function searchField(): HTMLInputElement {
  return elementOf('search', HTMLInputElement);
}

import type { Person } from '#source/client/family/family-types';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { Countdown } from '#source/client/controls/countdown';
import { isInside } from '#source/client/controls/elements';
import { searchHits } from '#source/client/controls/search-hits';
import { family } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { elementOf, isPhone } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';

const MAXIMUM_RESULT_COUNT = 8;
const TYPING_PAUSE_IN_MILLISECONDS = 250;
const typing = new Countdown();

export function startHeaderSize(): void {
  publishHeaderBottom();
  addEventListener('resize', publishHeaderBottom);
}

export function startTopSearch(): void {
  const { clear, field, results, toggle, wrap } = searchElements();
  field.addEventListener('input', () => {
    clear.hidden = field.value.length === 0;
    viewState.query = field.value;
    pageAction('updateHighlight')();
    typing.restart(runTopSearch, TYPING_PAUSE_IN_MILLISECONDS);
  });
  field.addEventListener('keydown', answerSearchKey);
  clear.addEventListener('click', () => {
    clearSearch();
    viewState.selectedId = null;
    pageAction('renderPanel')();
    pageAction('render')(false);
    field.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (isInside(wrap, event) || isInside(results, event)) {
      return;
    }
    hideResults();
    if (isPhone() && field.value.length === 0) {
      closePhoneSearch();
    }
  });
  toggle.addEventListener('click', () => {
    if (wrap.classList.contains('open')) {
      closePhoneSearch();
    } else {
      openPhoneSearch();
    }
  });
  registerWindow(WindowName.SEARCH, { close: closePhoneSearch, open: openPhoneSearch });
}

function answerSearchKey(event: KeyboardEvent): void {
  switch (event.key) {
    case 'Enter':
      event.preventDefault();
      openBestResult();
      break;
    case 'Escape':
      hideResults();
      if (isPhone()) {
        closePhoneSearch();
      }
      break;
  }
}

function clearSearch(): void {
  const { clear, field } = searchElements();
  clear.hidden = true;
  field.value = '';
  viewState.query = '';
  hideResults();
}

function closePhoneSearch(): void {
  const { toggle, wrap } = searchElements();
  wrap.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  hideResults();
  closedWindow(WindowName.SEARCH);
}

function emptyResult(): HTMLElement {
  const row = document.createElement('div');
  row.className = 'search-result none';
  row.textContent = controlsCopy.emptySearch;
  return row;
}

function hideResults(): void {
  const { results } = searchElements();
  typing.stop();
  results.hidden = true;
  results.replaceChildren();
}

function openBestResult(): void {
  typing.stop();
  pageAction('runSearch')();
  const { field } = searchElements();
  const searchText = field.value.trim();
  const best = searchText.length === 0 ? null : searchHits(family().people, searchText).at(0);
  if (best != null) {
    openResult(best.id);
  }
  pageAction('updateFiltersBadge')();
}

function openPhoneSearch(): void {
  if (!isPhone()) {
    return;
  }
  const { field, toggle, wrap } = searchElements();
  wrap.classList.add('open');
  toggle.setAttribute('aria-expanded', 'true');
  openedWindow(WindowName.SEARCH);
  field.focus({ preventScroll: true });
}

function openResult(id: string): void {
  clearSearch();
  if (isPhone()) {
    closePhoneSearch();
  }
  searchElements().field.blur();
  pageAction('openPerson')(id);
}

function resultButton({ id, name }: Person, index: number): HTMLElement {
  const button = document.createElement('button');
  button.className = index === 0 ? 'search-result best-result' : 'search-result';
  button.type = 'button';
  button.setAttribute('role', 'option');
  const nameText = document.createElement('span');
  nameText.textContent = name;
  button.append(nameText);
  const kinship = kinshipWithName(viewState.rootId, id);
  if (kinship.length > 0) {
    const kinshipText = document.createElement('small');
    kinshipText.textContent = kinship;
    button.append(kinshipText);
  }
  button.addEventListener('click', () => {
    openResult(id);
  });
  return button;
}

function publishHeaderBottom(): void {
  const bottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  document.documentElement.style.setProperty('--header-bottom', `${String(Math.round(bottom))}px`);
}

function runTopSearch(): void {
  const { field, results } = searchElements();
  const searchText = field.value.trim();
  viewState.query = field.value;
  if (searchText.length === 0) {
    hideResults();
  } else {
    const hits = searchHits(family().people, searchText).slice(0, MAXIMUM_RESULT_COUNT);
    results.replaceChildren(
      ...(hits.length === 0
        ? [emptyResult()]
        : hits.map((person, index) => resultButton(person, index))),
    );
    results.hidden = false;
  }
  pageAction('updateHighlight')();
}

function searchElements(): SearchElements {
  return {
    clear: elementOf('search-clear', HTMLElement),
    field: elementOf('search', HTMLInputElement),
    results: elementOf('search-results', HTMLElement),
    toggle: elementOf('search-toggle', HTMLElement),
    wrap: elementOf('header-search', HTMLElement),
  };
}

type SearchElements = {
  clear: HTMLElement;
  field: HTMLInputElement;
  results: HTMLElement;
  toggle: HTMLElement;
  wrap: HTMLElement;
};

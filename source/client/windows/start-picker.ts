import type { Person } from '#source/client/family/family-types';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import {
  currentStartPersonId,
  hasChosenStart,
  isViewerLinked,
  rememberViewer,
} from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { currentViewerId } from '#source/client/app/viewer';
import { closestElement, isHidden } from '#source/client/controls/elements';
import { family, findPerson, isGuest } from '#source/client/family/family-store';
import { comparePeople, isPersonMatch, personRowHtml } from '#source/client/family/people-list';
import { elementOf } from '#source/client/page/dom';
import { startPickerCopy, viewerText } from '#source/client/texts/windows-texts';
import { isLinkToView, welcomeVisitor } from '#source/client/tour/tour-memory';
import { GrowingList, plainSection } from '#source/client/windows/growing-list';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';

const list = new GrowingList(listElement);
const picker = { isAskingViewer: false };

function openStartPicker(): void {
  askFor(!isGuest() && currentViewerId() == null);
  const windowElement = startWindow();
  windowElement.hidden = false;
  openedWindow(WindowName.VIEW_AS);
  listElement().scrollTop = 0;
  focusWindow(windowElement);
}

export function startStartPicker(): void {
  registerPageActions({ openStartPicker });
  const windowElement = startWindow();
  registerWindow(WindowName.VIEW_AS, { close: closeStartPicker, open: openStartPicker });
  searchField().addEventListener('input', drawPeople);
  listElement().addEventListener('click', (event) => {
    const id = closestElement(event, '[data-start]')?.dataset.start;
    if (id != null) {
      choosePerson(id);
    }
  });
  elementOf('start-correction', HTMLElement).addEventListener('click', () => {
    askFor(true);
    windowElement.focus({ preventScroll: true });
  });
  windowElement.addEventListener('click', (event) => {
    if (event.target === windowElement) {
      closeStartPicker();
    }
  });
  for (const button of windowElement.querySelectorAll('[data-dismiss]')) {
    button.addEventListener('click', closeStartPicker);
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !isHidden(windowElement)) {
      closeStartPicker();
    }
  });
}

function askFor(isAskingViewer: boolean): void {
  const viewer = findPerson(currentViewerId());
  picker.isAskingViewer = isAskingViewer;
  elementOf('start-text', HTMLElement).textContent = isAskingViewer
    ? startPickerCopy.whoAreYou
    : startPickerCopy.changePerson;
  elementOf('start-viewer', HTMLElement).hidden = isAskingViewer || isGuest();
  elementOf('start-correction', HTMLElement).hidden = isViewerLinked() || isGuest();
  elementOf('start-viewer-text', HTMLElement).textContent = viewerText(viewer?.name ?? '');
  searchField().value = '';
  drawPeople();
}

function choosePerson(id: string): void {
  hideWindow();
  if (picker.isAskingViewer) {
    rememberViewer(id);
    storeText(StorageKey.AUTHOR, null);
  }
  viewState.selectedId = null;
  pageAction('renderPanel')();
  pageAction('setRootPerson')(id);
  pageAction('updateFiltersBadge')();
  if (isLinkToView()) {
    welcomeVisitor();
  } else {
    pageAction('showOpening')(welcomeVisitor);
  }
}

function closeStartPicker(): void {
  hideWindow();
  welcomeVisitor();
}

function drawPeople(): void {
  const searchText = searchField().value;
  const people = family().people.filter(
    (person) =>
      person.isPlaceholder !== true &&
      (!picker.isAskingViewer || person.isDeceased !== true) &&
      isPersonMatch(person.id, searchText),
  );
  const rows = people
    .toSorted(comparePeople)
    .map((person) => (): string => personButtonHtml(person));
  list.draw([
    rows.length === 0
      ? plainSection(`<p>${startPickerCopy.nobodyFound}</p>`)
      : { closing: '</div>', opening: '<div class="person-rows" data-rows>', rows },
  ]);
}

function hideWindow(): void {
  const windowElement = startWindow();
  windowElement.hidden = true;
  closedWindow(WindowName.VIEW_AS);
  returnFocus(windowElement);
}

function listElement(): HTMLElement {
  return elementOf('start-list', HTMLElement);
}

function personButtonHtml({ id }: Person): string {
  const isCurrent = hasChosenStart() && currentStartPersonId() === id;
  return `<button class="person-option" data-start="${id}" type="button"${isCurrent ? ' aria-current="true"' : ''}>${personRowHtml(id)}</button>`;
}

function searchField(): HTMLInputElement {
  return elementOf('start-search', HTMLInputElement);
}

function startWindow(): HTMLElement {
  return elementOf('start-modal', HTMLElement);
}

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
import { isHidden } from '#source/client/controls/elements';
import { family, findPerson, isGuest } from '#source/client/family/family-store';
import { comparePeople, isPersonMatch, personRowHtml } from '#source/client/family/people-list';
import { elementOf } from '#source/client/page/dom';
import { startPickerCopy, viewerText } from '#source/client/texts/windows-texts';
import { welcomeVisitor } from '#source/client/tour/tour-memory';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';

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
  pageAction('showOpening')(welcomeVisitor);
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
  const buttons = people.toSorted(comparePeople).map((person) => personButton(person));
  listElement().replaceChildren(...(buttons.length === 0 ? [emptyMessage()] : buttons));
}

function emptyMessage(): HTMLElement {
  const message = document.createElement('p');
  message.textContent = startPickerCopy.nobodyFound;
  return message;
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

function personButton({ id }: Person): HTMLElement {
  const button = document.createElement('button');
  button.className = 'person-option';
  button.innerHTML = personRowHtml(id);
  button.type = 'button';
  if (hasChosenStart() && currentStartPersonId() === id) {
    button.setAttribute('aria-current', 'true');
  }
  button.addEventListener('click', () => choosePerson(id));
  return button;
}

function searchField(): HTMLInputElement {
  return elementOf('start-search', HTMLInputElement);
}

function startWindow(): HTMLElement {
  return elementOf('start-modal', HTMLElement);
}

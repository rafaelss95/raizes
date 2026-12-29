import type { Person } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import {
  currentStartPersonId,
  hasChosenStart,
  rememberViewer,
} from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { currentViewerId } from '#source/client/app/viewer';
import { isHidden } from '#source/client/controls/elements';
import { showHint } from '#source/client/controls/messages';
import { family } from '#source/client/family/family-store';
import { comparePeople, isPersonMatch, personRowHtml } from '#source/client/family/people-list';
import { elementOf } from '#source/client/page/dom';
import { startPickerCopy } from '#source/client/texts/dialogs-texts';

export function openStartPicker(): void {
  elementOf('start-text', HTMLElement).textContent =
    currentViewerId() == null ? startPickerCopy.whoAreYou : startPickerCopy.changePerson;
  searchField().value = '';
  drawPeople();
  startDialog().hidden = false;
  listElement().scrollTop = 0;
}

export function startStartPicker(): void {
  const dialog = startDialog();
  searchField().addEventListener('input', drawPeople);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeStartPicker();
    }
  });
  for (const button of dialog.querySelectorAll('[data-dismiss]')) {
    button.addEventListener('click', closeStartPicker);
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !isHidden(dialog)) {
      closeStartPicker();
    }
  });
}

function choosePerson(id: string): void {
  startDialog().hidden = true;
  if (currentViewerId() == null) {
    rememberViewer(id);
  }
  viewState.selectedId = null;
  pageAction('renderPanel')();
  pageAction('setRootPerson')(id);
  pageAction('updateFiltersBadge')();
  pageAction('showOpening')(showHint);
}

function closeStartPicker(): void {
  startDialog().hidden = true;
  showHint();
}

function drawPeople(): void {
  const isAnyoneAllowed = currentViewerId() != null;
  const searchText = searchField().value;
  const people = family().people.filter(
    (person) =>
      person.isPlaceholder !== true &&
      (isAnyoneAllowed || person.isDeceased !== true) &&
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
  button.addEventListener('click', () => {
    choosePerson(id);
  });
  return button;
}

function searchField(): HTMLInputElement {
  return elementOf('start-search', HTMLInputElement);
}

function startDialog(): HTMLElement {
  return elementOf('start-modal', HTMLElement);
}

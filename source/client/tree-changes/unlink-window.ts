import { registerWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { closeSelects, enhanceSelect } from '#source/client/controls/select-menu';
import { family, findPerson, isKnownPerson } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { saveTreeChange } from '#source/client/tree-changes/edit-window';
import { closeFormSheet, drawForEditor } from '#source/client/tree-changes/editor-window';
import { chosenIds, linkChoices } from '#source/client/tree-changes/link-choices';
import { removableRelatives } from '#source/client/tree-changes/link-removal';
import {
  outcomeHtml,
  unlinkBodyHtml,
  unlinkFootHtml,
} from '#source/client/tree-changes/unlink-markup';
import { rememberFormValues } from '#source/client/windows/discard-confirmation';
import { waitingHtml } from '#source/client/windows/loading';
import { closeSheet, isSheetOpen, listenToSheet, showSheet } from '#source/client/windows/sheet';
import { startDismissal } from '#source/client/windows/window-dismissal';

const CHOICE = 'unlink-choice';
const FORM = 'unlink';
const REASON = 'unlink-reason';
const sheet = { element: 'unlink-modal', name: WindowName.UNLINK };
const screen: UnlinkScreen = { isBusy: false, openNumber: 0, personId: '' };

export function startUnlink(): void {
  registerPageActions({ openUnlink });
  registerWindow(sheet.name, { close: closeWithQuestion, open: openUnlink });
  startDismissal(elementOf(sheet.element, HTMLElement), closeWithQuestion);
  listenToSheet(sheet, pressButton, send);
  elementOf(sheet.element, HTMLElement).addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement) {
      showOutcome();
    }
  });
}

function bodyElement(): HTMLElement {
  return elementOf('unlink-body', HTMLElement);
}

function closeWithQuestion(): void {
  closeFormSheet(sheet, FORM);
}

function draw(): void {
  const { personId } = screen;
  const person = findPerson(personId);
  const choices = linkChoices(removableRelatives(family(), personId), family());
  if (person == null || choices.length === 0) {
    bodyElement().innerHTML = `<p class="sheet-message">${unlinkTexts.settled}</p>`;
    return;
  }
  bodyElement().innerHTML = unlinkBodyHtml(person, choices);
  footElement().innerHTML = unlinkFootHtml();
  for (const select of bodyElement().querySelectorAll('select')) {
    enhanceSelect(select, false);
  }
  showOutcome();
  rememberFormValues(FORM);
}

function footElement(): HTMLElement {
  return elementOf('unlink-foot', HTMLElement);
}

function openUnlink(personId: string): void {
  Object.assign(screen, { openNumber: screen.openNumber + 1, personId });
  showSheet(sheet, personId);
  bodyElement().innerHTML = waitingHtml(loadingTexts.unlink);
  footElement().replaceChildren();
  drawForEditor(sheet, screen, draw).catch(ignoreFailure);
}

function pressButton({ dataset }: HTMLButtonElement): void {
  if (dataset.cancel != null) {
    closeWithQuestion();
  } else if (dataset.retry != null) {
    openUnlink(screen.personId);
  }
}

function relativeIds(): ReadonlyArray<string> {
  return chosenIds(readChoice());
}

function readChoice(): string {
  const field = bodyElement().querySelector<HTMLInputElement | HTMLSelectElement>(
    `[data-element="${CHOICE}"]`,
  );
  return field?.value ?? '';
}

async function send(): Promise<void> {
  const { isBusy, openNumber, personId } = screen;
  if (isBusy) {
    return;
  }
  const reason = elementOf(REASON, HTMLTextAreaElement).value.trim();
  if (reason.length === 0) {
    showStatus(unlinkTexts.reasonMissing, true);
    elementOf(REASON, HTMLTextAreaElement).focus();
    return;
  }
  screen.isBusy = true;
  showStatus(unlinkTexts.saving, false);
  const failure = await saveTreeChange(
    { kind: ChangeKind.LINK, personId, reason, relativeIds: relativeIds() },
    { note: '', suggestionId: '' },
  );
  screen.isBusy = false;
  if (openNumber !== screen.openNumber || !isSheetOpen(sheet)) {
    return;
  }
  if (failure != null) {
    showStatus(failure, true);
    return;
  }
  closeSelects();
  closeSheet(sheet);
  if (isKnownPerson(personId)) {
    pageAction('openPerson')(personId);
  }
}

function showOutcome(): void {
  elementOf('unlink-outcome', HTMLElement).innerHTML = outcomeHtml(
    family(),
    screen.personId,
    relativeIds(),
  );
}

function showStatus(text: string, isError: boolean): void {
  const status = elementOf('unlink-status', HTMLElement);
  status.textContent = text;
  status.classList.toggle('error', isError);
}

type UnlinkScreen = { isBusy: boolean; openNumber: number; personId: string };

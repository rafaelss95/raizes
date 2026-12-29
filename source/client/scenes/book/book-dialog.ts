import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { firstName, normalizedText } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import {
  bookSceneHtml,
  growBook,
  openedBook,
  settledBook,
} from '#source/client/scenes/book/book-scene';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookFileName, bookTexts, bookTitle } from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';

enum BookStage {
  CHOICES = 'choices',
  READY = 'ready',
  WRITING = 'writing',
}

const FRAME_IN_MILLISECONDS = 16;
const PDF_TYPE = 'application/pdf';
const sheet = { element: 'book-modal', name: WindowName.BOOK };
const SPACE_PATTERN = /\s+/gu;
const choices = [
  { hint: bookTexts.treeHint, label: bookTexts.tree, part: BookPart.TREE },
  { hint: bookTexts.peopleHint, label: bookTexts.people, part: BookPart.PEOPLE },
  { hint: bookTexts.documentsHint, label: bookTexts.documents, part: BookPart.DOCUMENTS },
  { hint: '', label: bookTexts.index, part: BookPart.INDEX },
];
const state: BookState = { address: '', file: null, isBusy: false };

function openBook(): void {
  if (!state.isBusy) {
    elementOf('book-choices', HTMLElement).innerHTML = choicesHtml();
    elementOf('book-tree', HTMLElement).innerHTML = bookSceneHtml(
      bookTitle(firstName(viewState.rootId)),
    );
    forgetBook();
  }
  showSheet(sheet);
}

export function startBook(): void {
  registerPageActions({ openBook });
  startSheet(sheet, openBook);
  elementOf('book-create', HTMLElement).addEventListener('click', () => {
    createBook().catch(ignoreFailure);
  });
  elementOf('book-send', HTMLElement).addEventListener('click', () => {
    sendBook().catch(() => {
      offerDownload();
    });
  });
  elementOf('book-again', HTMLElement).addEventListener('click', () => {
    forgetBook();
    showNote(bookTexts.privacy, false);
    elementOf('book-create', HTMLElement).focus();
  });
  elementOf('book-choices', HTMLElement).addEventListener('change', () => {
    showNote(bookTexts.privacy, false);
  });
}

function canShareFile(file: File): boolean {
  return 'canShare' in navigator && navigator.canShare({ files: [file] });
}

function choicesHtml(): string {
  const labels = choices.map(({ hint, label, part }) => {
    const hintHtml = hint.length === 0 ? '' : `<small>${hint}</small>`;
    return `<label class="book-choice"><span>${label}${hintHtml}</span><input type="checkbox" checked value="${part}"/></label>`;
  });
  return `${labels.join('')}<p aria-live="polite" class="book-note" data-element="book-note">${bookTexts.privacy}</p>`;
}

function chosenParts(): ReadonlySet<BookPart> {
  const boxes = elementOf('book-choices', HTMLElement).querySelectorAll<HTMLInputElement>('input');
  const chosen = new Set([...boxes].flatMap(({ checked, value }) => (checked ? [value] : [])));
  return new Set(Object.values(BookPart).filter((part) => chosen.has(part)));
}

async function createBook(): Promise<void> {
  const parts = chosenParts();
  if (parts.size === 0) {
    showNote(bookTexts.chooseSomething, true);
    return;
  }
  setBusy(true);
  showStage(BookStage.WRITING);
  showProgress(0, bookTexts.preparing);
  const opened = openedBook();
  try {
    const { createdBook } = await import('#source/client/scenes/book/book-pages');
    const name = normalizedText(firstName(viewState.rootId)).replaceAll(SPACE_PATTERN, '-');
    const bytes = await createdBook(parts, showStep);
    await opened;
    await settledBook();
    showBook(new File([new Uint8Array(bytes)], bookFileName(name), { type: PDF_TYPE }));
  } catch {
    showStage(BookStage.CHOICES);
    showProgress(0, '');
    showNote(bookTexts.failure, true);
  } finally {
    setBusy(false);
  }
}

function forgetBook(): void {
  URL.revokeObjectURL(state.address);
  Object.assign(state, { address: '', file: null });
  elementOf('book-create', HTMLElement).hidden = false;
  elementOf('book-save', HTMLElement).hidden = true;
  elementOf('book-send', HTMLElement).hidden = true;
  showStage(BookStage.CHOICES);
  showProgress(0, '');
}

async function sendBook(): Promise<void> {
  if (state.file == null) {
    return;
  }
  try {
    await navigator.share({ files: [state.file] });
  } catch (error) {
    const isGivenUp = error instanceof DOMException && error.name === 'AbortError';
    if (!isGivenUp) {
      throw error;
    }
  }
}

function offerDownload(): void {
  elementOf('book-save', HTMLElement).hidden = false;
  elementOf('book-send', HTMLElement).hidden = true;
  showProgress(1, bookTexts.shareFailure);
}

function setBusy(isBusy: boolean): void {
  state.isBusy = isBusy;
  const button = elementOf('book-create', HTMLButtonElement);
  button.disabled = isBusy;
  button.textContent = isBusy ? bookTexts.creating : pageCopy.createBook;
}

function showBook(file: File): void {
  const canShare = canShareFile(file);
  const saveLink = elementOf('book-save', HTMLAnchorElement);
  state.file = file;
  state.address = URL.createObjectURL(file);
  saveLink.href = state.address;
  saveLink.download = file.name;
  saveLink.hidden = canShare;
  elementOf('book-create', HTMLElement).hidden = true;
  elementOf('book-send', HTMLElement).hidden = !canShare;
  showStage(BookStage.READY);
  showProgress(1, bookTexts.ready);
}

function showNote(text: string, isError: boolean): void {
  const note = elementOf('book-note', HTMLElement);
  note.textContent = text;
  note.dataset.error = String(isError);
}

function showProgress(share: number, text: string): void {
  growBook(share);
  elementOf('book-status', HTMLElement).textContent = text;
}

function showStep(share: number, text: string): Promise<void> {
  showProgress(share, text);
  return new Promise((resolve) => {
    setTimeout(resolve, FRAME_IN_MILLISECONDS);
  });
}

function showStage(stage: BookStage): void {
  elementOf(sheet.element, HTMLElement).dataset.stage = stage;
}

type BookState = { address: string; file: File | null; isBusy: boolean };

import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { family } from '#source/client/family/family-store';
import { firstName, normalizedText } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { BookFilm } from '#source/client/scenes/book-film/book-film';
import { filmNames } from '#source/client/scenes/book-film/film-names';
import { BookPreview } from '#source/client/scenes/book-preview/book-preview';
import { hidePhrases, showLastPhrase, showPhrase } from '#source/client/scenes/book/book-phrases';
import { BookPart } from '#source/client/scenes/book/book-types';
import {
  bookFileName,
  bookTexts,
  bookTitleLines,
  readyText,
} from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

enum BookStage {
  CHOICES = 'choices',
  READY = 'ready',
  WRITING = 'writing',
}

const FRAME_IN_MILLISECONDS = 16;
const LONGEST_CLOSING_IN_MILLISECONDS = 12_000;
const PDF_TYPE = 'application/pdf';
const sheet = { element: 'book-modal', name: WindowName.BOOK };
const SPACE_PATTERN = /\s+/gu;
const choices = [
  { hint: bookTexts.treeHint, label: bookTexts.tree, part: BookPart.TREE },
  { hint: bookTexts.storiesHint, label: storiesTexts.title, part: BookPart.STORIES },
  { hint: bookTexts.peopleHint, label: bookTexts.people, part: BookPart.PEOPLE },
  { hint: bookTexts.documentsHint, label: bookTexts.documents, part: BookPart.DOCUMENTS },
  { hint: '', label: bookTexts.index, part: BookPart.INDEX },
];
const state: BookState = { address: '', film: null, isBusy: false, preview: null, written: null };

function openBook(): void {
  if (state.written?.rootId === viewState.rootId && state.written.family === family()) {
    showWrittenBook(state.written.text, true);
  } else if (!state.isBusy) {
    elementOf('book-choices', HTMLElement).innerHTML = choicesHtml();
    forgetBook();
  }
  showSheet(sheet);
  state.preview?.stop();
  state.preview = new BookPreview(elementOf('book-cover', HTMLCanvasElement), {
    rootId: viewState.rootId,
    titleLines: bookTitleLines(firstName(viewState.rootId)),
  });
  state.preview.show(chosenParts());
}

export function startBook(): void {
  state.written = null;
  registerPageActions({ openBook });
  startSheet(sheet, openBook);
  elementOf('book-create', HTMLElement).addEventListener('click', () => {
    createBook().catch(ignoreFailure);
  });
  elementOf('book-again', HTMLElement).addEventListener('click', () => {
    showChoices();
    elementOf(sheet.element, HTMLElement).focus({ preventScroll: true });
  });
  elementOf('book-choices', HTMLElement).addEventListener('change', () => {
    showNote('', false);
    state.preview?.show(chosenParts());
  });
}

function choicesHtml(): string {
  const labels = choices.map(({ hint, label, part }) => {
    const hintHtml = hint.length === 0 ? '' : `<small>${hint}</small>`;
    return `<label class="book-choice"><span>${label}${hintHtml}</span><input type="checkbox" checked value="${part}"/></label>`;
  });
  return `<canvas aria-hidden="true" class="book-cover" data-element="book-cover"></canvas><div>${labels.join('')}<p aria-live="polite" class="book-note" data-element="book-note"></p></div>`;
}

function chosenParts(): ReadonlySet<BookPart> {
  const boxes = elementOf('book-choices', HTMLElement).querySelectorAll<HTMLInputElement>('input');
  const chosen = new Set([...boxes].flatMap(({ checked, value }) => (checked ? [value] : [])));
  return new Set(Object.values(BookPart).filter((part) => chosen.has(part)));
}

async function waitForClosedBook(): Promise<void> {
  const longestWait = new Promise((resolve) => {
    setTimeout(resolve, LONGEST_CLOSING_IN_MILLISECONDS);
  });
  await Promise.race([state.film?.close(), longestWait]);
}

async function createBook(): Promise<void> {
  const parts = chosenParts();
  if (parts.size === 0) {
    showNote(bookTexts.chooseSomething, true);
    return;
  }
  const written = { family: family(), parts: [...parts].join(' '), rootId: viewState.rootId };
  const { written: earlier } = state;
  const isSameBook =
    earlier?.parts === written.parts &&
    earlier.rootId === written.rootId &&
    earlier.family === written.family;
  if (isSameBook && earlier.isComplete) {
    showWrittenBook(earlier.text, true);
    return;
  }
  forgetBook();
  state.preview?.show(new Set());
  setBusy(true);
  showStage(BookStage.WRITING);
  showProgress(0);
  showPhrase(bookTexts.preparingCover);
  state.film = new BookFilm(elementOf('book-film', HTMLCanvasElement), {
    names: filmNames(written.rootId),
    titleLines: bookTitleLines(firstName(written.rootId)),
  });
  try {
    const { createdBook } = await import('#source/client/scenes/book/book-pages');
    const name = normalizedText(firstName(written.rootId)).replaceAll(SPACE_PATTERN, '-');
    const { bytes, missingSheetCount } = await createdBook(parts, showStep, written.rootId);
    const file = new File([new Uint8Array(bytes)], bookFileName(name), { type: PDF_TYPE });
    showLastPhrase(bookTexts.closing);
    await waitForClosedBook();
    const text = readyText(missingSheetCount);
    keepBook(file, text);
    state.written = { ...written, isComplete: missingSheetCount === 0, text };
  } catch {
    forgetBook();
    showNote(bookTexts.failure, true);
  } finally {
    setBusy(false);
  }
}

function forgetBook(): void {
  state.film?.stop();
  state.film = null;
  URL.revokeObjectURL(state.address);
  Object.assign(state, { address: '', written: null });
  showChoices();
}

function keepBook(file: File, text: string): void {
  const saveLink = elementOf('book-save', HTMLAnchorElement);
  state.address = URL.createObjectURL(file);
  saveLink.href = state.address;
  saveLink.download = file.name;
  showWrittenBook(text, false);
}

function setBusy(isBusy: boolean): void {
  state.isBusy = isBusy;
  const button = elementOf('book-create', HTMLButtonElement);
  button.disabled = isBusy;
  button.textContent = isBusy ? bookTexts.creating : pageCopy.createBook;
}

function showButtons(shown: ReadonlyArray<string>): void {
  for (const name of ['book-again', 'book-create', 'book-save']) {
    elementOf(name, HTMLElement).hidden = !shown.includes(name);
  }
}

function showChoices(): void {
  state.preview?.show(chosenParts());
  showButtons(['book-create']);
  showStage(BookStage.CHOICES);
  showNote('', false);
  showProgress(0);
  showStatus('');
}

function showNote(text: string, isError: boolean): void {
  const note = elementOf('book-note', HTMLElement);
  note.textContent = text;
  note.dataset.error = String(isError);
}

function showProgress(share: number): void {
  state.film?.tell(share);
  const bar = elementOf('book-progress', HTMLElement);
  bar.style.transform = `scaleX(${String(share)})`;
  bar.setAttribute('aria-valuenow', String(Math.round(share * 100)));
}

function showStatus(text: string): void {
  hidePhrases();
  elementOf('book-status', HTMLElement).textContent = text;
}

function showStep(share: number, text: string): Promise<void> {
  showProgress(share);
  showPhrase(text);
  return new Promise((resolve) => {
    setTimeout(resolve, FRAME_IN_MILLISECONDS);
  });
}

function showStage(stage: BookStage): void {
  elementOf(sheet.element, HTMLElement).dataset.stage = stage;
}

function showWrittenBook(text: string, isReturning: boolean): void {
  showButtons(isReturning ? ['book-again', 'book-save'] : ['book-save']);
  showStage(BookStage.READY);
  showProgress(1);
  showStatus(text);
}

type BookState = {
  address: string;
  film: BookFilm | null;
  isBusy: boolean;
  preview: BookPreview | null;
  written: WrittenBook | null;
};

type WrittenBook = {
  family: Family;
  isComplete: boolean;
  parts: string;
  rootId: string;
  text: string;
};

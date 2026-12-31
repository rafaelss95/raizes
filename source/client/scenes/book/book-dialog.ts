import type { Family } from '#source/client/family/family-types';
import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { explainMissingFile, neededFile } from '#source/client/app/lazy-parts';
import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { shownAddress } from '#source/client/app/page-address';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { isSheetOpen, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { family } from '#source/client/family/family-store';
import { firstName, normalizedText } from '#source/client/family/names';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { BookFilm } from '#source/client/scenes/book-film/book-film';
import { filmNames } from '#source/client/scenes/book-film/film-names';
import { measuredBook } from '#source/client/scenes/book-preview/book-count';
import { BookPreview } from '#source/client/scenes/book-preview/book-preview';
import {
  closePageViewer,
  openPageViewer,
  startPageViewer,
} from '#source/client/scenes/book-preview/page-viewer';
import {
  choicesHtml,
  chosenParts,
  forgetCounts,
  showCounts,
} from '#source/client/scenes/book/book-choices';
import { hidePhrases, showLastPhrase, showPhrase } from '#source/client/scenes/book/book-phrases';
import {
  bookFileName,
  bookTexts,
  bookTitleLines,
  readyText,
} from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { MissingFileError } from '#source/errors/missing-file-error';

enum BookStage {
  CHOICES = 'choices',
  GATHERING = 'gathering',
  READY = 'ready',
  WRITING = 'writing',
}

const FRAME_IN_MILLISECONDS = 16;
const LONGEST_CLOSING_IN_MILLISECONDS = 12_000;
const QUIET_IN_MILLISECONDS = 900;
const PDF_TYPE = 'application/pdf';
const sheet = { element: 'book-modal', name: WindowName.BOOK };
const SPACE_PATTERN = /\s+/gu;
const state: BookState = {
  address: '',
  film: null,
  isBusy: false,
  measure: Promise.resolve(null),
  preview: null,
  token: null,
  written: null,
};

function openBook(): void {
  if (state.isBusy) {
    showSheet(sheet);
    return;
  }
  if (state.written?.rootId === viewState.rootId && state.written.family === family()) {
    showWrittenBook(state.written.text, true);
  } else {
    elementOf('book-choices', HTMLElement).innerHTML = choicesHtml();
    forgetCounts();
    forgetBook();
  }
  closePageViewer();
  showSheet(sheet);
  state.preview?.stop();
  state.preview = new BookPreview(viewState.rootId, (enlarged) => {
    openPageViewer(enlarged, state.measure);
  });
  state.preview.show(chosenParts());
  measure().catch(ignoreFailure);
}

export function startBook(): void {
  state.written = null;
  registerPageActions({ openBook });
  startSheet(sheet, openBook);
  startPageViewer();
  elementOf('book-create', HTMLElement).addEventListener('click', () => {
    createBook().catch(ignoreFailure);
  });
  elementOf('book-again', HTMLElement).addEventListener('click', () => {
    showChoices();
    elementOf(sheet.element, HTMLElement).focus({ preventScroll: true });
  });
  elementOf('book-choices', HTMLElement).addEventListener('change', () => {
    showNote(bookTexts.enlarge, false);
    state.preview?.show(chosenParts());
    showCounts();
    measure(QUIET_IN_MILLISECONDS).catch(ignoreFailure);
  });
}

async function waitForClosedBook(): Promise<void> {
  const longestWait = new Promise((resolve) => {
    setTimeout(resolve, LONGEST_CLOSING_IN_MILLISECONDS);
  });
  await Promise.race([state.film?.close(), longestWait]);
}

async function createBook(): Promise<void> {
  const parts = chosenParts();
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
  setBusy(true);
  const film = elementOf('book-film', HTMLCanvasElement);
  Object.assign(film, { height: 0, width: 0 });
  showStage(BookStage.GATHERING);
  elementOf('book-body', HTMLElement).scrollTo({
    behavior: isMotionReduced() ? 'auto' : 'smooth',
    top: 0,
  });
  await state.preview?.gather(film);
  showStage(BookStage.WRITING);
  showProgress(0);
  showPhrase(bookTexts.preparingCover);
  state.film = new BookFilm(film, {
    names: filmNames(written.rootId),
    titleLines: bookTitleLines(firstName(written.rootId)),
  });
  try {
    const { createdBook } = await neededFile(() => import('#source/client/scenes/book/book-pages'));
    const name = normalizedText(firstName(written.rootId)).replaceAll(SPACE_PATTERN, '-');
    const { bytes, missingSheetCount } = await createdBook(parts, showStep, written.rootId);
    const file = new File([new Uint8Array(bytes)], bookFileName(name), { type: PDF_TYPE });
    showLastPhrase(bookTexts.closing);
    await waitForClosedBook();
    const text = readyText(missingSheetCount);
    keepBook(file, text);
    state.written = { ...written, isComplete: missingSheetCount === 0, text };
  } catch (error) {
    forgetBook();
    await explainFailure(error, { onRetry: createAgain, text: bookTexts.failure });
  } finally {
    setBusy(false);
  }
}

async function explainedMeasure(
  wait: number,
  isWanted: () => boolean,
): Promise<SampledBook | null> {
  try {
    return await measuredAfter(wait, isWanted);
  } catch (error) {
    if (isWanted()) {
      forgetCounts();
      await explainFailure(error, { onRetry: measureAgain, text: bookTexts.pagesFailure });
    }
    return null;
  }
}

function createAgain(): void {
  createBook().catch(ignoreFailure);
}

async function explainFailure(error: unknown, { onRetry, text }: Explained): Promise<void> {
  showNote(text, true);
  if (!(error instanceof MissingFileError)) {
    return;
  }
  await explainMissingFile({ address: shownAddress, onRetry });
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

async function measure(wait = 0): Promise<void> {
  const token = Symbol('measure');
  state.token = token;
  const isWanted = (): boolean => state.token === token && isSheetOpen(sheet);
  const measured = explainedMeasure(wait, isWanted);
  state.measure = measured;
  if (wait === 0) {
    showCounting();
  }
  const book = await measured;
  if (book != null && isWanted()) {
    showCounts(book);
    await state.preview?.tell(book);
  }
}

function measureAgain(): void {
  showNote(bookTexts.enlarge, false);
  measure().catch(ignoreFailure);
}

async function measuredAfter(wait: number, isWanted: () => boolean): Promise<SampledBook | null> {
  if (wait > 0) {
    await new Promise((resolve) => {
      setTimeout(resolve, wait);
    });
  }
  return isWanted() ? measuredBook(chosenParts(), viewState.rootId, isWanted) : null;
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
  state.preview?.restore();
  showButtons(['book-create']);
  showStage(BookStage.CHOICES);
  showNote(bookTexts.enlarge, false);
  showProgress(0);
  showStatus('');
}

function showCounting(): void {
  elementOf('book-total', HTMLElement).textContent = bookTexts.counting;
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
  measure: Promise<SampledBook | null>;
  preview: BookPreview | null;
  token: symbol | null;
  written: WrittenBook | null;
};

type Explained = { onRetry: () => void; text: string };

type WrittenBook = {
  family: Family;
  isComplete: boolean;
  parts: string;
  rootId: string;
  text: string;
};

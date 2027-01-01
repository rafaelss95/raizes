import type { Family } from '#source/client/family/family-types';
import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import { explainMissingFile, neededFile } from '#source/client/app/lazy-parts';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { shownAddress } from '#source/client/app/page-address';
import { viewState } from '#source/client/app/view-state';
import { closestElement, ignoreFailure } from '#source/client/controls/elements';
import { family } from '#source/client/family/family-store';
import { firstName, normalizedText } from '#source/client/family/names';
import { readableDocuments } from '#source/client/family/readable-documents';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { BookFilm } from '#source/client/scenes/book-film/book-film';
import { filmNames } from '#source/client/scenes/book-film/film-names';
import { measuredBook, measuredDocuments } from '#source/client/scenes/book-preview/book-count';
import { BookPreview } from '#source/client/scenes/book-preview/book-preview';
import {
  closePageViewer,
  openPageViewer,
  startPageViewer,
} from '#source/client/scenes/book-preview/page-viewer';
import { choicesHtml, showChosen } from '#source/client/scenes/book/book-choices';
import {
  forgetPageCounts,
  hasDocumentPages,
  rememberCounts,
  rememberDocumentPages,
  uncountedChoice,
} from '#source/client/scenes/book/book-counts';
import { showLastPhrase, showPhrase } from '#source/client/scenes/book/book-phrases';
import {
  closeBookPicker,
  openBookPicker,
  showPickedPages,
  startBookPicker,
} from '#source/client/scenes/book/book-picker';
import {
  bookChoice,
  ChosenShare,
  choiceKey,
  chooseEverything,
  choosePart,
  chosenParts,
  restoreSelection,
  shareOf,
} from '#source/client/scenes/book/book-selection';
import {
  BOOK_ELEMENT,
  BookStage,
  showButtons,
  showNote,
  showProgressBar,
  showStage,
  showStatus,
} from '#source/client/scenes/book/book-stage';
import { bookPartOf, pickedPartOf } from '#source/client/scenes/book/book-types';
import {
  bookFileName,
  bookTexts,
  bookTitleLines,
  readyText,
} from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { isSheetOpen, showSheet, startSheet } from '#source/client/windows/sheet';
import { MissingFileError } from '#source/errors/missing-file-error';

const CHOICES_TEXT: string = BookStage.CHOICES;
const FRAME_IN_MILLISECONDS = 16;
const LONGEST_CLOSING_IN_MILLISECONDS = 12_000;
const QUIET_IN_MILLISECONDS = 900;
const PDF_TYPE = 'application/pdf';
const sheet = { element: BOOK_ELEMENT, name: WindowName.BOOK };
const SPACE_PATTERN = /\s+/gu;
const state: BookState = {
  address: '',
  film: null,
  hasFailed: false,
  isBusy: false,
  measure: Promise.resolve(null),
  preview: null,
  shownScreen: null,
  token: null,
  written: null,
};

function openBook(value = ''): void {
  const picked = pickedPartOf(value);
  if (isSheetOpen(sheet) && picked !== state.shownScreen) {
    showScreen(picked);
    return;
  }
  if (state.isBusy) {
    showSheet(sheet);
    return;
  }
  if (state.written?.rootId === viewState.rootId && state.written.family === family()) {
    showWrittenBook(state.written.text, true);
  } else {
    restoreSelection();
    forgetPageCounts();
    elementOf('book-choices', HTMLElement).innerHTML = choicesHtml();
    forgetBook();
  }
  showChosen();
  closePageViewer();
  showSheet(sheet);
  showScreen(picked);
  state.preview?.stop();
  state.preview = new BookPreview(viewState.rootId, {
    onEnlarge: (enlarged): void => openPageViewer(enlarged, bookToEnlarge),
    onRetry: measureAgain,
  });
  state.preview.show(chosenParts());
  measure().catch(ignoreFailure);
}

export function startBook(): void {
  state.written = null;
  registerPageActions({ openBook });
  startSheet(sheet, openBook);
  startPageViewer();
  startBookPicker({ onChange: changeChoice, onClose: (): void => showScreen(null) });
  elementOf(sheet.element, HTMLElement).addEventListener('close', closeBookPicker);
  elementOf('book-create', HTMLElement).addEventListener('click', () => {
    createBook().catch(ignoreFailure);
  });
  elementOf('book-again', HTMLElement).addEventListener('click', () => {
    showChoices();
    elementOf(sheet.element, HTMLElement).focus({ preventScroll: true });
  });
  const choices = elementOf('book-choices', HTMLElement);
  choices.addEventListener('change', (event) => {
    const value = closestElement(event, 'input')?.getAttribute('value');
    const part = bookPartOf(value);
    if (part != null) {
      choosePart(part, shareOf(part) === ChosenShare.NONE);
      changeChoice();
    }
  });
  choices.addEventListener('click', (event) => {
    const button = closestElement(event, 'button');
    const picked = pickedPartOf(button?.dataset.pick);
    if (picked != null) {
      showScreen(picked);
    } else if (button?.dataset.element === 'book-everything') {
      chooseEverything();
      changeChoice();
    }
  });
}

function bookToEnlarge(): Promise<SampledBook | null> {
  if (state.hasFailed) {
    measureAgain();
  }
  return state.measure;
}

function changeChoice(): void {
  showNote(bookTexts.enlarge, false);
  state.preview?.show(chosenParts());
  showChosen();
  measure(QUIET_IN_MILLISECONDS).catch(ignoreFailure);
}

async function waitForClosedBook(): Promise<void> {
  const longestWait = new Promise((resolve) => {
    setTimeout(resolve, LONGEST_CLOSING_IN_MILLISECONDS);
  });
  await Promise.race([state.film?.close(), longestWait]);
}

async function createBook(): Promise<void> {
  const choice = bookChoice();
  const written = { choice: choiceKey(choice), family: family(), rootId: viewState.rootId };
  const { written: earlier } = state;
  const isSameBook =
    earlier?.choice === written.choice &&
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
    const { bytes, missingSheetCount } = await createdBook(choice, showStep, written.rootId);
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
      state.hasFailed = true;
      state.preview?.fail();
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
  const { size } = bookChoice().personIds;
  const measured = explainedMeasure(wait, isWanted);
  Object.assign(state, { hasFailed: false, measure: measured });
  const book = await measured;
  if (book == null || !isWanted()) {
    return;
  }
  rememberCounts(book, size);
  showChosen();
  showPickedPages();
  await Promise.all([state.preview?.tell(book), measureOthers(isWanted)]);
}

function measureAgain(): void {
  showNote(bookTexts.enlarge, false);
  state.preview?.wait();
  measure().catch(ignoreFailure);
}

async function measureUncountedParts(isWanted: () => boolean): Promise<void> {
  const choice = uncountedChoice();
  const book = choice && (await measuredBook(choice, viewState.rootId, { isWanted }));
  if (choice != null && book != null) {
    rememberCounts(book, choice.personIds.size);
    showChosen();
  }
}

async function measureOthers(isWanted: () => boolean): Promise<void> {
  await measureUncountedParts(isWanted);
  const others = readableDocuments().filter(({ id }) => !hasDocumentPages(id));
  const counts = others.length === 0 ? null : await measuredDocuments(others, isWanted);
  if (counts != null) {
    rememberDocumentPages(counts);
    showChosen();
    showPickedPages();
  }
}

async function measuredAfter(wait: number, isWanted: () => boolean): Promise<SampledBook | null> {
  if (wait > 0) {
    await new Promise((resolve) => {
      setTimeout(resolve, wait);
    });
  }
  return isWanted() ? measuredBook(bookChoice(), viewState.rootId, { isWanted, showPages }) : null;
}

function setBusy(isBusy: boolean): void {
  state.isBusy = isBusy;
  const button = elementOf('book-create', HTMLButtonElement);
  button.disabled = isBusy;
  button.textContent = isBusy ? bookTexts.creating : pageCopy.createBook;
}

function showChoices(): void {
  state.preview?.restore();
  showButtons(['book-create']);
  showStage(BookStage.CHOICES);
  showNote(bookTexts.enlarge, false);
  showProgress(0);
  showStatus('');
}

function showPages(book: SampledBook): void {
  state.preview?.draw(book).catch(ignoreFailure);
}

function showProgress(share: number): void {
  state.film?.tell(share);
  showProgressBar(share);
}

function showScreen(picked: PickedPart | null): void {
  const { stage } = elementOf(sheet.element, HTMLElement).dataset;
  const shown = stage === CHOICES_TEXT ? picked : null;
  state.shownScreen = shown;
  openedWindow(sheet.name, shown ?? '');
  if (shown == null) {
    closeBookPicker();
  } else {
    openBookPicker(shown);
  }
}

function showStep(share: number, text: string): Promise<void> {
  showProgress(share);
  showPhrase(text);
  return new Promise((resolve) => {
    setTimeout(resolve, FRAME_IN_MILLISECONDS);
  });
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
  hasFailed: boolean;
  isBusy: boolean;
  measure: Promise<SampledBook | null>;
  preview: BookPreview | null;
  shownScreen: PickedPart | null;
  token: symbol | null;
  written: WrittenBook | null;
};

type Explained = { onRetry: () => void; text: string };

type WrittenBook = {
  choice: string;
  family: Family;
  isComplete: boolean;
  rootId: string;
  text: string;
};

import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { readableDocuments } from '#source/client/family/readable-documents';
import { measuredBook, measuredDocuments } from '#source/client/scenes/book-preview/book-count';
import {
  drawPictures,
  failPictures,
  tellPageCounts,
  waitForPictures,
} from '#source/client/scenes/book-preview/tile-pictures';
import {
  hasDocumentPages,
  rememberCounts,
  rememberDocumentPages,
  uncountedChoice,
} from '#source/client/scenes/book/book-counts';
import { showBookNote } from '#source/client/scenes/book/book-desk';
import { explainBookFailure } from '#source/client/scenes/book/book-failure';
import { bookChoice } from '#source/client/scenes/book/book-selection';
import { bookTexts } from '#source/client/texts/book-texts';

const QUIET_IN_MILLISECONDS = 900;
const state: MeasureState = { hasFailed: false, measure: Promise.resolve(null), token: null };

export function measureBook(wait = 0): void {
  measure(wait).catch(ignoreFailure);
}

export function measureBookAgain(): void {
  showBookNote(bookTexts.enlarge);
  waitForPictures();
  measureBook();
}

export function measureChangedBook(): void {
  showBookNote(bookTexts.enlarge);
  measureBook(QUIET_IN_MILLISECONDS);
}

export function measuredBookToEnlarge(): Promise<SampledBook | null> {
  if (state.hasFailed) {
    measureBookAgain();
  }
  return state.measure;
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
      failPictures();
      await explainBookFailure(error, { onRetry: measureBookAgain, text: bookTexts.pagesFailure });
    }
    return null;
  }
}

async function measure(wait: number): Promise<void> {
  const token = Symbol('measure');
  state.token = token;
  const isWanted = (): boolean => state.token === token && openWindows().has(WindowName.BOOK);
  const { size } = bookChoice().personIds;
  const measured = explainedMeasure(wait, isWanted);
  Object.assign(state, { hasFailed: false, measure: measured });
  const book = await measured;
  if (book == null || !isWanted()) {
    return;
  }
  rememberCounts(book, size);
  tellPageCounts(book);
  await Promise.all([drawPictures(book), measureOthers(isWanted)]);
}

async function measuredAfter(wait: number, isWanted: () => boolean): Promise<SampledBook | null> {
  if (wait > 0) {
    await new Promise((resolve) => {
      setTimeout(resolve, wait);
    });
  }
  return isWanted() ? measuredBook(bookChoice(), viewState.rootId, { isWanted, showPages }) : null;
}

async function measureOthers(isWanted: () => boolean): Promise<void> {
  await measureUncountedParts(isWanted);
  const others = readableDocuments().filter(({ id }) => !hasDocumentPages(id));
  const counts = others.length === 0 ? null : await measuredDocuments(others, isWanted);
  if (counts != null) {
    rememberDocumentPages(counts);
  }
}

async function measureUncountedParts(isWanted: () => boolean): Promise<void> {
  const choice = uncountedChoice();
  const book = choice && (await measuredBook(choice, viewState.rootId, { isWanted }));
  if (choice != null && book != null) {
    rememberCounts(book, choice.personIds.size);
  }
}

function showPages(book: SampledBook): void {
  drawPictures(book).catch(ignoreFailure);
}

type MeasureState = {
  hasFailed: boolean;
  measure: Promise<SampledBook | null>;
  token: symbol | null;
};

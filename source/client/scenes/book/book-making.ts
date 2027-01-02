import type { Family } from '#source/client/family/family-types';
import { neededFile } from '#source/client/app/lazy-parts';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { BookStage } from '#source/client/design-system/book-stage';
import { family } from '#source/client/family/family-store';
import { firstName, normalizedText } from '#source/client/family/names';
import { BookFilm } from '#source/client/scenes/book-film/book-film';
import { filmNames } from '#source/client/scenes/book-film/film-names';
import { bookDesk, changeBookDesk, showBookChoices } from '#source/client/scenes/book/book-desk';
import { explainBookFailure } from '#source/client/scenes/book/book-failure';
import { hidePhrases, showLastPhrase, showPhrase } from '#source/client/scenes/book/book-phrases';
import { bookChoice, choiceKey } from '#source/client/scenes/book/book-selection';
import {
  bookFileName,
  bookTexts,
  bookTitleLines,
  readyText,
} from '#source/client/texts/book-texts';

const FRAME_IN_MILLISECONDS = 16;
const LONGEST_CLOSING_IN_MILLISECONDS = 12_000;
const PDF_TYPE = 'application/pdf';
const SPACE_PATTERN = /\s+/gu;
const state: MakingState = { film: null, gathered: null, rootId: '', written: null };

export function createBook(): void {
  makeBook().catch(ignoreFailure);
}

export function finishGathering(): void {
  state.gathered?.();
  state.gathered = null;
}

export function forgetBook(): void {
  state.film?.stop();
  URL.revokeObjectURL(bookDesk.current().file?.address ?? '');
  Object.assign(state, { film: null, written: null });
  changeBookDesk({ file: null });
  showBookChoices();
}

export function showFilmOn(canvas: HTMLCanvasElement): void {
  const { film, rootId } = state;
  const { share, stage } = bookDesk.current();
  if (film == null) {
    state.film = new BookFilm(canvas, {
      isFinished: stage === BookStage.READY,
      names: filmNames(rootId),
      titleLines: bookTitleLines(firstName(rootId)),
    });
    state.film.tell(share);
  } else {
    film.showOn(canvas);
  }
}

export function showWrittenBook(): boolean {
  const { written } = state;
  const isShowing = written?.rootId === viewState.rootId && written.family === family();
  if (isShowing) {
    showReady(written.text, true);
  }
  return isShowing;
}

async function closedFilm(): Promise<void> {
  const longestWait = new Promise((resolve) => {
    setTimeout(resolve, LONGEST_CLOSING_IN_MILLISECONDS);
  });
  await Promise.race([state.film?.close(), longestWait]);
}

async function gatheredPages(): Promise<void> {
  await new Promise<void>((resolve) => {
    state.gathered = resolve;
    changeBookDesk({ stage: BookStage.GATHERING });
  });
}

async function makeBook(): Promise<void> {
  const choice = bookChoice();
  const key = choiceKey(choice);
  const { rootId } = viewState;
  const isSameBook = state.written?.choice === key && state.written.isComplete;
  if (isSameBook && showWrittenBook()) {
    return;
  }
  forgetBook();
  state.rootId = rootId;
  const writtenFamily = family();
  changeBookDesk({ isBusy: true });
  await gatheredPages();
  changeBookDesk({ share: 0, stage: BookStage.WRITING });
  showPhrase(bookTexts.preparingCover);
  try {
    const { createdBook } = await neededFile(() => import('#source/client/scenes/book/book-pages'));
    const { bytes, missingSheetCount } = await createdBook(choice, showStep, rootId);
    const name = normalizedText(firstName(rootId)).replaceAll(SPACE_PATTERN, '-');
    const file = new File([new Uint8Array(bytes)], bookFileName(name), { type: PDF_TYPE });
    showLastPhrase(bookTexts.closing);
    await closedFilm();
    const text = readyText(missingSheetCount);
    changeBookDesk({ file: { address: URL.createObjectURL(file), name: file.name } });
    showReady(text, false);
    const isComplete = missingSheetCount === 0;
    state.written = { choice: key, family: writtenFamily, isComplete, rootId, text };
  } catch (error) {
    forgetBook();
    await explainBookFailure(error, { onRetry: createBook, text: bookTexts.failure });
  } finally {
    changeBookDesk({ isBusy: false });
  }
}

function showReady(status: string, isReturning: boolean): void {
  hidePhrases();
  changeBookDesk({ isReturning, share: 1, stage: BookStage.READY, status });
}

function showStep(share: number, text: string): Promise<void> {
  state.film?.tell(share);
  changeBookDesk({ share });
  showPhrase(text);
  return new Promise((resolve) => {
    setTimeout(resolve, FRAME_IN_MILLISECONDS);
  });
}

type MakingState = {
  film: BookFilm | null;
  gathered: (() => void) | null;
  rootId: string;
  written: WrittenBook | null;
};

type WrittenBook = {
  choice: string;
  family: Family;
  isComplete: boolean;
  rootId: string;
  text: string;
};

import { Store } from '#source/client/app/store';

export enum PhraseLine {
  FIRST = 'first',
  SECOND = 'second',
}

const LONGEST_QUEUE = 3;
const READING_TIME_IN_MILLISECONDS = 1600;
export const bookPhrases = new Store<BookPhrases>({ first: '', second: '', shown: null });
const state: PhraseState = { latest: '', queue: [], shownAt: 0, waiting: null };

export function hidePhrases(): void {
  clearTimeout(state.waiting ?? undefined);
  Object.assign(state, { latest: '', queue: [], shownAt: 0, waiting: null });
  bookPhrases.change({ ...bookPhrases.current(), shown: null });
}

export function showLastPhrase(text: string): void {
  state.queue = [];
  showPhrase(text);
}

export function showPhrase(text: string): void {
  if (text === state.latest) {
    return;
  }
  state.latest = text;
  state.queue = [state.queue.slice(0, LONGEST_QUEUE - 1), text].flat();
  if (state.waiting == null) {
    waitForChange();
  }
}

function changePhrase(): void {
  const [text, ...queue] = state.queue;
  Object.assign(state, { queue, waiting: null });
  if (text == null) {
    return;
  }
  const phrases = bookPhrases.current();
  const isSecondShown = phrases.shown === PhraseLine.SECOND;
  const line = isSecondShown ? PhraseLine.FIRST : PhraseLine.SECOND;
  bookPhrases.change({ ...phrases, [line]: text, shown: line });
  state.shownAt = Date.now();
  waitForChange();
}

function waitForChange(): void {
  const wait = state.shownAt + READING_TIME_IN_MILLISECONDS - Date.now();
  if (state.queue.length === 0) {
    return;
  }
  if (wait > 0) {
    state.waiting = setTimeout(changePhrase, wait);
  } else {
    changePhrase();
  }
}

type BookPhrases = { first: string; second: string; shown: PhraseLine | null };

type PhraseState = {
  latest: string;
  queue: ReadonlyArray<string>;
  shownAt: number;
  waiting: ReturnType<typeof setTimeout> | null;
};

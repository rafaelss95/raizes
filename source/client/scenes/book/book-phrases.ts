import { elementOf } from '#source/client/page/dom';

const LONGEST_QUEUE = 3;
const READING_TIME_IN_MILLISECONDS = 1600;
const lines = ['book-phrase-first', 'book-phrase-second'];
const state: PhraseState = { latest: '', queue: [], shownAt: 0, waiting: null };

export function hidePhrases(): void {
  clearTimeout(state.waiting ?? undefined);
  Object.assign(state, { latest: '', queue: [], shownAt: 0, waiting: null });
  for (const line of lines) {
    elementOf(line, HTMLElement).dataset.shown = 'false';
  }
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
  const [current, next] = lines.map((line) => elementOf(line, HTMLElement));
  Object.assign(next?.dataset ?? {}, { shown: 'true' });
  Object.assign(next ?? {}, { textContent: text });
  Object.assign(current?.dataset ?? {}, { shown: 'false' });
  lines.reverse();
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

type PhraseState = {
  latest: string;
  queue: ReadonlyArray<string>;
  shownAt: number;
  waiting: ReturnType<typeof setTimeout> | null;
};

import { beforeEach, expect, test, vi } from 'vitest';
import { hidePhrases, showLastPhrase, showPhrase } from '#source/client/scenes/book/book-phrases';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

const LONG_ENOUGH_IN_MILLISECONDS = 3000;
const waiting = new Map<number, () => void>();

function endWait(): void {
  const waited = [...waiting.values()];
  waiting.clear();
  vi.setSystemTime(Date.now() + LONG_ENOUGH_IN_MILLISECONDS);
  for (const run of waited) {
    run();
  }
}

function shownPhrases(): ReadonlyArray<string> {
  return ['book-phrase-first', 'book-phrase-second'].flatMap((name) => {
    const { dataset, textContent } = controlOf(name);
    return dataset.shown === 'true' ? [textContent] : [];
  });
}

beforeEach(() => {
  openWholePage();
  waiting.clear();
  vi.stubGlobal('setTimeout', (run: () => void) => {
    waiting.set(waiting.size + 1, run);
    return waiting.size;
  });
  vi.stubGlobal('clearTimeout', (id: number) => {
    waiting.delete(id);
  });
  hidePhrases();
});

test('leaves each phrase long enough to read, in order', () => {
  showPhrase('one');
  showPhrase('two');
  showPhrase('two');
  showPhrase('three');
  expect(shownPhrases()).toStrictEqual(['one']);
  endWait();
  expect(shownPhrases()).toStrictEqual(['two']);
  endWait();
  expect(shownPhrases()).toStrictEqual(['three']);
  endWait();
  expect(waiting.size).toBe(0);
});

test('skips to the newest phrase when many are waiting', () => {
  for (const phrase of ['one', 'two', 'three', 'four', 'five']) {
    showPhrase(phrase);
  }
  endWait();
  endWait();
  endWait();
  expect(shownPhrases()).toStrictEqual(['five']);
});

test('shows the last phrase before the ones that wait', () => {
  showPhrase('one');
  showPhrase('two');
  showLastPhrase('end');
  endWait();
  expect(shownPhrases()).toStrictEqual(['end']);
});

test('drops the waiting phrases once the book is ready', () => {
  showPhrase('one');
  showPhrase('two');
  hidePhrases();
  endWait();
  expect(shownPhrases()).toStrictEqual([]);
});

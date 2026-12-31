const ELLIPSIS = '…';
const NEIGHBOR_COUNT = 5;
const WORD_PATTERN = /\S+\s*/gu;

export function changedPart(text: string, other: string): ChangedPart {
  const words = wordsOf(text);
  const otherWords = wordsOf(other);
  const startCount = sharedCount(words, otherWords);
  const endCount = sharedCount(
    words.slice(startCount).toReversed(),
    otherWords.slice(startCount).toReversed(),
  );
  const endIndex = words.length - endCount;
  return {
    changed: words.slice(startCount, endIndex).join(''),
    end: words.slice(endIndex).join(''),
    start: words.slice(0, startCount).join(''),
  };
}

export function changedExcerpt(text: string, other: string): string {
  const { changed, end, start } = changedPart(text, other);
  const startWords = wordsOf(start);
  const endWords = wordsOf(end);
  return [
    startWords.length > NEIGHBOR_COUNT ? ELLIPSIS : '',
    startWords.slice(-NEIGHBOR_COUNT).join(''),
    changed,
    endWords.slice(0, NEIGHBOR_COUNT).join('').trimEnd(),
    endWords.length > NEIGHBOR_COUNT ? ELLIPSIS : '',
  ].join('');
}

function sharedCount(words: ReadonlyArray<string>, others: ReadonlyArray<string>): number {
  const index = words.findIndex((word, place) => word.trimEnd() !== others[place]?.trimEnd());
  return index === -1 ? words.length : index;
}

function wordsOf(text: string): ReadonlyArray<string> {
  return text.match(WORD_PATTERN) ?? [];
}

export type ChangedPart = { changed: string; end: string; start: string };

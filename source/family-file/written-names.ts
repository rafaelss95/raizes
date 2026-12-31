import type { StoredFamily } from '#source/family-file/stored-family';

const ABBREVIATION_MARK = '.';
const ACCENT_PATTERN = /\p{Mark}/gu;
const CAPITALIZED_PATTERN = /\p{Uppercase_Letter}\p{Lowercase_Letter}+/gu;
const CAPITAL_START_PATTERN = /^\p{Uppercase_Letter}/u;
const SHORT_HEAD_LENGTH = 2;
const SPACE_PATTERN = /\s+/u;
const soundRules = [
  [/ph/gu, 'f'],
  [/y/gu, 'i'],
  [/(?<![ln])h/gu, ''],
  [/x(?=p)|ç|z|c(?=[ei])/gu, 's'],
  [/am$/gu, 'ao'],
  [/u/gu, 'o'],
  [/e/gu, 'i'],
  [/(?<letter>.)\k<letter>/gu, '$<letter>'],
] as const;

export function firstNameOf(name: string): string {
  const [first = ''] = name.split(SPACE_PATTERN);
  return first;
}

export function nameReaderOf({ documents, people }: StoredFamily): NameReader {
  const written = [
    people.map(({ name }) => name),
    documents.map(({ modernText }) => modernText),
  ].flat();
  const counts = new Map<string, number>();
  for (const text of written) {
    for (const [word] of text.matchAll(CAPITALIZED_PATTERN)) {
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  const words = [...counts.keys()].toSorted(
    (one, other) => (counts.get(other) ?? 0) - (counts.get(one) ?? 0),
  );
  const known = new Map<string, string>();
  for (const word of words) {
    const key = soundOf(word);
    known.set(key, known.get(key) ?? word);
  }
  const readWord = (word: string): string =>
    word.includes(ABBREVIATION_MARK)
      ? (words.find((candidate) => isShortFor(word, candidate)) ?? word)
      : (known.get(soundOf(word)) ?? word);
  return {
    keyOf: (word) => soundOf(readWord(word)),
    read: (name) =>
      name
        .split(SPACE_PATTERN)
        .map((word) => (CAPITAL_START_PATTERN.test(word) ? readWord(word) : word))
        .join(' '),
  };
}

function isShortFor(short: string, word: string): boolean {
  const letters = plain(short).replaceAll(ABBREVIATION_MARK, '');
  const full = plain(word);
  let start = 0;
  for (const letter of letters) {
    const index = full.indexOf(letter, start);
    if (index === -1) {
      return false;
    }
    start = index + 1;
  }
  const [head = ''] = plain(short).split(ABBREVIATION_MARK);
  return (
    full.length > letters.length &&
    full.startsWith(head.slice(0, SHORT_HEAD_LENGTH)) &&
    full.at(-1) === letters.at(-1)
  );
}

function plain(text: string): string {
  return text.normalize('NFD').replaceAll(ACCENT_PATTERN, '').toLowerCase();
}

function soundOf(word: string): string {
  let sound = plain(word);
  for (const [pattern, replacement] of soundRules) {
    sound = sound.replaceAll(pattern, replacement);
  }
  return sound;
}

export type NameReader = { keyOf: (word: string) => string; read: (name: string) => string };

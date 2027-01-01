import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import type { Word } from '#source/client/search/found-words';
import { groupedBy } from '#source/client/family/grouped';
import { glossaryEntries } from '#source/client/glossary/glossary-entries';
import { wordsOf } from '#source/client/search/found-words';
import { ordinaryPhrases } from '#source/client/texts/glossary-texts';

const ABBREVIATION_MARK = '.';
const SPACE_PATTERN = /^[\s-]+$/u;
const writtenPhrases = glossaryEntries.flatMap((entry) =>
  [entry.word, ...entry.forms].map((text) => phraseOf(text, entry)),
);
const phrasesByStart = groupedBy(
  [ordinaryPhrases.map((text) => phraseOf(text, null)), writtenPhrases]
    .flat()
    .toSorted((one, other) => other.words.length - one.words.length),
  ({ words }) => words.at(0),
);

export function glossaryMatches(text: string): ReadonlyArray<GlossaryMatch> {
  const words = wordsOf(text);
  const matches: GlossaryMatch[] = [];
  let index = 0;
  while (index < words.length) {
    const phrase = phraseAt(text, words, index);
    const length = phrase?.words.length ?? 1;
    const first = words[index];
    const last = words[index + length - 1];
    if (phrase?.entry != null && first != null && last != null) {
      matches.push({ end: last.end, entry: phrase.entry, start: first.start });
    }
    index += length;
  }
  return matches;
}

function gapsIn(text: string, words: ReadonlyArray<Word>): ReadonlyArray<string> {
  return words.slice(1).map(({ start }, index) => text.slice(words[index]?.end, start));
}

function isSameGap(written: string, wanted = ''): boolean {
  return wanted === ABBREVIATION_MARK ? written === wanted : SPACE_PATTERN.test(written);
}

function phraseAt(text: string, words: ReadonlyArray<Word>, index: number): Phrase | null {
  const candidates = phrasesByStart.get(words[index]?.spelling.whole) ?? [];
  return (
    candidates.find(({ gaps, words: wanted }) => {
      const written = words.slice(index, index + wanted.length);
      return (
        written.length === wanted.length &&
        written.every(({ spelling }, place) => spelling.whole === wanted[place]) &&
        gapsIn(text, written).every((gap, place) => isSameGap(gap, gaps[place]))
      );
    }) ?? null
  );
}

function phraseOf(text: string, entry: GlossaryEntry | null): Phrase {
  const words = wordsOf(text);
  return { entry, gaps: gapsIn(text, words), words: words.map(({ spelling }) => spelling.whole) };
}

export type GlossaryMatch = { end: number; entry: GlossaryEntry; start: number };

type Phrase = {
  entry: GlossaryEntry | null;
  gaps: ReadonlyArray<string>;
  words: ReadonlyArray<string>;
};

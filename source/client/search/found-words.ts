import type { Spelling } from '#source/client/search/old-spelling';
import { isSameWord, spellingOf } from '#source/client/search/old-spelling';

const LONGEST_SPAN_IN_WORDS = 12;
const SHORTEST_WORD = 3;
const WORD_PATTERN = /[\p{L}\p{M}\p{N}]+/gu;

export function foundWords(words: ReadonlyArray<Word>, searched: SearchedWords): FoundWords | null {
  const matches = words.flatMap((word, index) => {
    const answers = searched.flatMap((each, place) =>
      isSameWord(word.spelling, each) ? [place] : [],
    );
    return answers.length === 0 ? [] : [{ answers, index, word }];
  });
  const groups = matches.flatMap((_match, start) => {
    const group = wholeGroup(matches.slice(start), searched.length);
    return group == null ? [] : [group];
  });
  const [closest] = groups.toSorted((one, other) => spanOf(one) - spanOf(other));
  return closest == null
    ? null
    : {
        allWords: [...new Set(groups.flatMap((group) => group.map(({ word }) => word)))],
        closest: closest.map(({ word }) => word),
      };
}

export function searchedWords(searchText: string): SearchedWords {
  return wordsOf(searchText).flatMap(({ end, spelling, start }) =>
    end - start >= SHORTEST_WORD ? [spelling] : [],
  );
}

export function wordsOf(text: string): ReadonlyArray<Word> {
  return [...text.matchAll(WORD_PATTERN)].map(({ 0: word, index }) => ({
    end: index + word.length,
    spelling: spellingOf(word),
    start: index,
  }));
}

function spanOf(group: ReadonlyArray<Match>): number {
  return (group.at(-1)?.index ?? 0) - (group.at(0)?.index ?? 0);
}

function wholeGroup(
  matches: ReadonlyArray<Match>,
  wantedCount: number,
): ReadonlyArray<Match> | null {
  const answered = new Set<number>();
  const group: Match[] = [];
  const firstIndex = matches.at(0)?.index ?? 0;
  for (const match of matches) {
    if (match.index - firstIndex >= LONGEST_SPAN_IN_WORDS) {
      return null;
    }
    group.push(match);
    for (const answer of match.answers) {
      answered.add(answer);
    }
    if (answered.size === wantedCount) {
      return group;
    }
  }
  return null;
}

export type FoundWords = { allWords: ReadonlyArray<Word>; closest: ReadonlyArray<Word> };

type Match = { answers: ReadonlyArray<number>; index: number; word: Word };

export type SearchedWords = ReadonlyArray<Spelling>;

export type Word = { end: number; spelling: Spelling; start: number };

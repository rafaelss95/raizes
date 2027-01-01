import type { GlossaryWord } from '#source/client/texts/glossary-texts';
import { normalizedText } from '#source/client/family/names';
import { churchWords } from '#source/client/texts/church-words';
import { colonyWords } from '#source/client/texts/colony-words';
import { justiceWords } from '#source/client/texts/justice-words';
import { peopleWords } from '#source/client/texts/people-words';

const OTHER_CHARACTERS_PATTERN = /[^a-z]+/gu;
const ID_SEPARATOR = '-';
export const glossaryEntries: ReadonlyArray<GlossaryEntry> = [
  churchWords,
  colonyWords,
  justiceWords,
  peopleWords,
]
  .flat()
  .map(({ forms, meaning, word }) => ({ forms, id: wordId(word), meaning, word }))
  .toSorted((one, other) => one.id.localeCompare(other.id));

export function glossaryEntry(id: string): GlossaryEntry | null {
  return glossaryEntries.find((entry) => entry.id === id) ?? null;
}

function wordId(word: string): string {
  return normalizedText(word).replaceAll(OTHER_CHARACTERS_PATTERN, ID_SEPARATOR);
}

type EntryName = { id: string };

export type GlossaryEntry = EntryName & GlossaryWord;

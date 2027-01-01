import type { Person } from '#source/client/family/family-types';
import { searchedNames } from '#source/client/family/names';
import { citationsOf } from '#source/client/questions/document-citations';
import { nameParticles } from '#source/client/texts/card-texts';
import { oldSpellings } from '#source/client/texts/spelling-texts';

const MAXIMUM_NAME_COUNT = 12;
const PARENTHESES_PATTERN = /\s*\(.*?\)/gu;

export function namesToSearch(person: Person): ReadonlyArray<string> {
  const written = [searchedNames(person), citationsOf(person.id).map(({ name }) => name)]
    .flat()
    .map((name) => name.replaceAll(PARENTHESES_PATTERN, ''));
  const [main = ''] = written;
  const names = [written, shortName(main), written.flatMap((name) => oldSpellings(name))].flat();
  return [...new Set(names)].slice(0, Math.max(MAXIMUM_NAME_COUNT, new Set(written).size));
}

function shortName(name: string): string {
  const words = name.split(' ').filter((word) => !nameParticles.has(word.toLowerCase()));
  return [words.at(0) ?? '', words.length > 1 ? (words.at(-1) ?? '') : ''].join(' ').trim();
}

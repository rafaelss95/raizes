import type { Person } from '#source/client/family/family-types';
import { family, personOf } from '#source/client/family/family-store';
import { awkwardInitials, cardCopy, nameParticles } from '#source/client/texts/card-texts';

const DIACRITIC_PATTERN = /\p{Mark}/gu;
const PARENTHESES_PATTERN = /\(.*?\)/gu;
const PLACEHOLDER_PATTERN = /^(.*\d)\s*([^(]*?)\s*\(/u;
const SPACES_PATTERN = /\s+/u;

export function firstName(id: string): string {
  return splitName(personOf(id)).givenName;
}

export function hasOnlyFirstName({ isPlaceholder, name }: Person): boolean {
  return isPlaceholder !== true && !SPACES_PATTERN.test(name.trim());
}

export function initials(name: string): string {
  const words = name
    .replaceAll(PARENTHESES_PATTERN, '')
    .split(' ')
    .filter((word) => word.length > 0);
  const first = firstCharacter(words.at(0));
  const later = words.slice(1).toReversed();
  const surnames = later.filter((word) => !nameParticles.has(word));
  const particles = later.filter((word) => nameParticles.has(word));
  const pairs = [surnames, particles].flat().map((word) => `${first}${firstCharacter(word)}`);
  const chosen = pairs.find((pair) => !awkwardInitials.has(normalizedText(pair))) ?? first;
  return chosen.toUpperCase();
}

export function nameWithSurname(id: string): string {
  const { givenName, surname } = splitName(personOf(id));
  return [givenName, surname].filter((part) => part.length > 0).join(' ');
}

export function normalizedText(text: string): string {
  return text.normalize('NFD').replaceAll(DIACRITIC_PATTERN, '').toLowerCase();
}

export function searchedNames({ name, registry, searchNames = [] }: Person): ReadonlyArray<string> {
  return [name, registry ?? [], searchNames].flat();
}

export function shortPersonName(person: Person): string {
  const { givenName, surname } = splitName(person);
  if (surname.endsWith(cardCopy.juniorSuffix)) {
    return `${givenName} ${cardCopy.juniorSuffix}`;
  }
  return person.isPlaceholder === true ? `${givenName}${cardCopy.toConfirm}` : givenName;
}

export function splitName(person: Person): SplitName {
  if (person.isPlaceholder === true) {
    const [, givenName = person.name, surname = ''] = PLACEHOLDER_PATTERN.exec(person.name) ?? [];
    return { givenName, surname };
  }
  const words = person.name.split(SPACES_PATTERN);
  const surnames = new Set(family().surnames);
  const firstSurname = words.findIndex((word, index) => index > 0 && surnames.has(word));
  if (firstSurname === -1) {
    return { givenName: person.name, surname: '' };
  }
  const start = withoutParticles(words, firstSurname);
  const last = words.at(-1) === cardCopy.juniorSuffix ? words.length - 1 - 1 : words.length - 1;
  const end = nameParticles.has(words[last - 1] ?? '') ? last - 1 : last;
  return {
    givenName: words.slice(0, start).join(' '),
    surname: words.slice(Math.max(end, start)).join(' '),
  };
}

function firstCharacter(word = ''): string {
  const [character = ''] = word;
  return character;
}

function withoutParticles(words: ReadonlyArray<string>, start: number): number {
  return nameParticles.has(words[start - 1] ?? '') ? withoutParticles(words, start - 1) : start;
}

export type SplitName = { givenName: string; surname: string };

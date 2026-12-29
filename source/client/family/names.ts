import type { Person } from '#source/client/family/family-types';
import { family, personOf } from '#source/client/family/family-store';

const DIACRITIC_PATTERN = /\p{Mark}/gu;
const PLACEHOLDER_PATTERN = /^(.*\d)\s*([^(]*?)\s*\(/u;
const SUFFIX = 'Filho';
const nameParticles = new Set(['da', 'das', 'de', 'do', 'dos']);

export function firstName(id: string): string {
  return splitName(personOf(id)).givenName;
}

export function initials(name: string): string {
  const words = name
    .replaceAll(/\(.*?\)/gu, '')
    .split(' ')
    .filter((word) => word.length > 0);
  const first = words.at(0)?.charAt(0) ?? '';
  const last = words.length > 1 ? (words.at(-1)?.charAt(0) ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export function normalizedText(text: string): string {
  return text.normalize('NFD').replaceAll(DIACRITIC_PATTERN, '').toLowerCase();
}

export function splitName(person: Person): SplitName {
  if (person.isPlaceholder === true) {
    const [, givenName = person.name, surname = ''] = PLACEHOLDER_PATTERN.exec(person.name) ?? [];
    return { givenName, surname };
  }
  const words = person.name.split(/\s+/u);
  const surnames = new Set(family().surnames);
  const firstSurname = words.findIndex((word, index) => index > 0 && surnames.has(word));
  if (firstSurname === -1) {
    return { givenName: person.name, surname: '' };
  }
  const start = withoutParticles(words, firstSurname);
  const last = words.at(-1) === SUFFIX ? words.length - 1 - 1 : words.length - 1;
  const end = nameParticles.has(words[last - 1] ?? '') ? last - 1 : last;
  return {
    givenName: words.slice(0, start).join(' '),
    surname: words.slice(Math.max(end, start)).join(' '),
  };
}

function withoutParticles(words: ReadonlyArray<string>, start: number): number {
  return nameParticles.has(words[start - 1] ?? '') ? withoutParticles(words, start - 1) : start;
}

export type SplitName = { givenName: string; surname: string };

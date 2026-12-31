import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { byGender } from '#source/client/family/relatives';
import { listedText } from '#source/client/texts/joined-text';
import { storiesTexts } from '#source/client/texts/stories-texts';

const NAME_PATTERN = /\[\[(?<id>[\w-]+)\|(?<name>[^\]]*)\]\]/gu;

export function fullName(id: string): string {
  return named(id, personOf(id).name);
}

export function fullNames(ids: ReadonlyArray<string>): string {
  return listedText(ids.map((id) => fullName(id)));
}

export function placedNames(text: string): PlacedNames {
  let removed = 0;
  const names = [...text.matchAll(NAME_PATTERN)].map((match) => {
    const [marked, id = '', name = ''] = match;
    const start = match.index - removed;
    removed += marked.length - name.length;
    return { id, start };
  });
  return { names, plain: replacedNames(text, (_id, name) => name) };
}

export function replacedNames(text: string, replace: (id: string, name: string) => string): string {
  return text.replaceAll(NAME_PATTERN, (_match, id: string, name: string) => replace(id, name));
}

export function shortName(id: string): string {
  return named(id, firstName(id));
}

export function shortNames(ids: ReadonlyArray<string>): string {
  return listedText(ids.map((id) => shortName(id)));
}

export function subjectOf(id: string): string {
  const pronoun = byGender(id, storiesTexts.pronouns);
  return pronoun.length === 0 ? shortName(id) : pronoun;
}

function named(id: string, name: string): string {
  return `[[${id}|${name}]]`;
}

export type PlacedName = { id: string; start: number };

type PlacedNames = { names: ReadonlyArray<PlacedName>; plain: string };

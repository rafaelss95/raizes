import type { FamilyDocument, Person } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';

const NAME_MARK_PATTERN = /\[([^|\]]+)\|\w+\]/gu;

export function bookPeople(): ReadonlyArray<Person> {
  return family().people.filter(({ isPlaceholder }) => isPlaceholder !== true);
}

export function originalText({ passages }: FamilyDocument): string {
  return passages.flatMap(({ lines }) => lines.map(({ text }) => text)).join(' ');
}

export function plainLine(text: string): string {
  return text.replaceAll(NAME_MARK_PATTERN, '$1');
}

import type { DocumentPassage, FamilyDocument, Person } from '#source/client/family/family-types';
import { family, findPerson } from '#source/client/family/family-store';
import { firstName, normalizedText } from '#source/client/family/names';

const LETTER = String.raw`\p{Letter}`;
const NAME_MARK_PATTERN = /\[([^|\]]+)\|(\w+)\]/gu;
const SHORT_NAME_WORD_COUNT = 2;
const SPECIAL_CHARACTER_PATTERN = /[$()*+.?[\\\]^{|}]/gu;

export function bookPeople(): ReadonlyArray<Person> {
  return family().people.filter(({ isPlaceholder }) => isPlaceholder !== true);
}

export function deceasedPeople(): ReadonlyArray<Person> {
  return bookPeople().filter((person) => isDeceased(person));
}

export function isDeceased(person: Person | null): boolean {
  return person?.isDeceased === true;
}

export function plainLine(text: string): string {
  return text.replaceAll(NAME_MARK_PATTERN, '$1');
}

export function originalText({ passages }: FamilyDocument): string {
  return passages.flatMap(({ lines }) => lines.map(({ text }) => text)).join(' ');
}

export function printableDocuments(): ReadonlyArray<FamilyDocument> {
  const mentions = livingMentionPattern();
  return family().documents.filter((familyDocument) => {
    const { modernText, partnerId, passages, people, personId, title } = familyDocument;
    const texts = [title, modernText, originalText(familyDocument)];
    const ids = [
      [personId, people, partnerId ?? []].flat(),
      passages.flatMap((passage) => markedIds(passage)),
      texts.flatMap((text) =>
        [...text.matchAll(NAME_MARK_PATTERN)].map((mark) => mark.at(-1) ?? ''),
      ),
    ];
    return (
      ids.flat().every((id) => isDeceased(findPerson(id))) &&
      texts.every((text) => !isMention(mentions, plainLine(text)))
    );
  });
}

export function printableTexts(texts: ReadonlyArray<string>): ReadonlyArray<string> {
  const mentions = livingMentionPattern();
  return texts.filter((text) => text.length > 0 && !isMention(mentions, text));
}

function isMention(mentions: RegExp | null, text: string): boolean {
  return mentions?.test(normalizedText(text)) === true;
}

function livingMentionPattern(): RegExp | null {
  const deceasedNames = new Set(
    deceasedPeople().flatMap(({ id }) => normalizedText(firstName(id))),
  );
  const names = family().people.flatMap((person) => {
    const { id, name } = person;
    if (isDeceased(person)) {
      return [];
    }
    const givenName = normalizedText(firstName(id));
    const shortName = name.split(' ').slice(0, SHORT_NAME_WORD_COUNT).join(' ');
    return [
      normalizedText(name),
      normalizedText(shortName),
      deceasedNames.has(givenName) ? [] : givenName,
    ].flat();
  });
  const choices = [...new Set(names)].map((name) =>
    name.replaceAll(SPECIAL_CHARACTER_PATTERN, String.raw`\$&`),
  );
  return choices.length === 0
    ? null
    : new RegExp(`(?<!${LETTER})(?:${choices.join('|')})(?!${LETTER})`, 'u');
}

function markedIds({ lines }: DocumentPassage): ReadonlyArray<string> {
  return lines.flatMap(({ names = [] }) => names.map(({ personId }) => personId));
}

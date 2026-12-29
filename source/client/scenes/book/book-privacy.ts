import type { DocumentPassage, FamilyDocument, Person } from '#source/client/family/family-types';
import { family, findPerson } from '#source/client/family/family-store';
import {
  firstName,
  nameWithSurname,
  normalizedText,
  searchedNames,
} from '#source/client/family/names';

const LETTER = String.raw`\p{Letter}`;
const NAME_MARK_PATTERN = /\[([^|\]]+)\|(\w+)\]/gu;
const NOTHING = '(?!)';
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
  const mentions = livingMentionPatterns();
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
  const mentions = livingMentionPatterns();
  return texts.filter((text) => text.length > 0 && !isMention(mentions, text));
}

function isMention({ deceased, given, whole }: MentionPatterns, text: string): boolean {
  const searched = normalizedText(text);
  return whole.test(searched) || given.test(searched.replaceAll(deceased, ' '));
}

function livingMentionPatterns(): MentionPatterns {
  const living = family().people.filter((person) => !isDeceased(person));
  const deceasedNames = deceasedPeople().flatMap((person) =>
    wholeNames([searchedNames(person), nameWithSurname(person.id)].flat()),
  );
  return {
    deceased: namesPattern(deceasedNames, 'gu'),
    given: namesPattern(
      living.flatMap((person) => [firstName(person.id), shortNames(person)].flat()),
      'u',
    ),
    whole: namesPattern(
      living.flatMap((person) => {
        const shortName = person.name.split(' ').slice(0, SHORT_NAME_WORD_COUNT).join(' ');
        return wholeNames([searchedNames(person), shortName].flat());
      }),
      'u',
    ),
  };
}

function markedIds({ lines }: DocumentPassage): ReadonlyArray<string> {
  return lines.flatMap(({ names = [] }) => names.map(({ personId }) => personId));
}

function namesPattern(names: ReadonlyArray<string>, flags: string): RegExp {
  const choices = [...new Set(names.map((name) => normalizedText(name)))]
    .toSorted((one, other) => other.length - one.length)
    .map((name) => name.replaceAll(SPECIAL_CHARACTER_PATTERN, String.raw`\$&`));
  return choices.length === 0
    ? new RegExp(NOTHING, flags)
    : new RegExp(`(?<!${LETTER})(?:${choices.join('|')})(?!${LETTER})`, flags);
}

function shortNames(person: Person): ReadonlyArray<string> {
  return searchedNames(person).filter((name) => name.length > 0 && !name.includes(' '));
}

function wholeNames(names: ReadonlyArray<string>): ReadonlyArray<string> {
  return names.filter((name) => name.includes(' '));
}

type MentionPatterns = { deceased: RegExp; given: RegExp; whole: RegExp };

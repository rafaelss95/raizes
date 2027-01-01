import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { WrittenFact } from '#source/client/tree-changes/written-facts';
import { findPerson, isKnownPerson } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import {
  AnswerShape,
  answerShapeOf,
  RecollectionKind,
  recollectionKindOf,
} from '#source/client/recollections/recollection-kind';
import { recollectionPatterns, recollectionTexts } from '#source/client/texts/recollection-texts';
import { toldByText } from '#source/client/texts/tree-changes-texts';
import { FactField, Relation } from '#source/client/tree-changes/change-types';
import { writtenDateOrNull } from '#source/client/tree-changes/written-date';

const DETAIL_SEPARATOR = ', ';
const SOURCE_SEPARATOR = '; ';
const fieldsByKind = {
  [RecollectionKind.BIRTH]: FactField.BIRTH,
  [RecollectionKind.BIRTHDAY]: null,
  [RecollectionKind.BIRTHPLACE]: FactField.BIRTH,
  [RecollectionKind.DEATH]: FactField.DEATH,
  [RecollectionKind.PARENTS]: null,
  [RecollectionKind.WEDDING]: FactField.MARRIAGE,
  [RecollectionKind.WEDDING_PLACE]: FactField.MARRIAGE,
} satisfies Record<RecollectionKind, FactField | null>;

export function toldFactField(suggestion: FamilySuggestion | null): FactField | null {
  const kind = recollectionKindOf(suggestion?.recollectionId ?? '');
  return kind == null ? null : fieldsByKind[kind];
}

export function toldParent(suggestion: FamilySuggestion | null): ToldParent | null {
  const child = findPerson(suggestion?.personId);
  const parent = suggestion == null ? null : writtenParent(suggestion);
  if (child == null || parent == null) {
    return null;
  }
  const isMother = parent.relation === Relation.MOTHER;
  const isKnown = isKnownPerson(isMother ? child.mother : child.father);
  return isKnown ? null : { ...parent, isDeceased: child.isDeceased === true };
}

export function withToldAnswer(
  known: WrittenFact,
  { authorName, message, recollectionId }: FamilySuggestion,
  today: Date,
): WrittenFact {
  const kind = recollectionKindOf(recollectionId);
  const answer = message.trim();
  const isLikely = known.proof === Proof.PROBABLE;
  const told = {
    ...known,
    proof: isLikely ? Proof.PROBABLE : Proof.FAMILY,
    source: joined([known.source, toldByText(authorName)], SOURCE_SEPARATOR),
  };
  const isCity = kind != null && answerShapeOf(kind) === AnswerShape.CITY;
  if (isCity && known.place.length === 0) {
    return { ...told, place: answer };
  }
  const isDate = !isCity && writtenDateOrNull(answer, today) != null;
  return isDate && known.date.length === 0
    ? { ...told, date: answer }
    : { ...told, details: joined([known.details, answer], DETAIL_SEPARATOR) };
}

function joined(parts: ReadonlyArray<string>, separator: string): string {
  return parts.filter((part) => part.length > 0).join(separator);
}

function writtenParent({ message, recollectionId }: FamilySuggestion): WrittenParent | null {
  const isAboutParents = recollectionKindOf(recollectionId) === RecollectionKind.PARENTS;
  const { label, name } = recollectionPatterns.toldParent.exec(message)?.groups ?? {};
  return isAboutParents && name != null
    ? { name, relation: label === recollectionTexts.mother ? Relation.MOTHER : Relation.FATHER }
    : null;
}

type ToldParent = ToldState & WrittenParent;

type ToldState = { isDeceased: boolean };

type WrittenParent = { name: string; relation: Relation };

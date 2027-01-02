import type { Disagreement, Reading } from '#source/client/family/disagreements';
import type { FamilyDocument } from '#source/client/family/family-types';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { disagreementsBetween } from '#source/client/family/disagreements';
import { isLockedDocument } from '#source/client/family/document-access';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';

export enum PairSide {
  FIRST = 'first',
  SECOND = 'second',
}

export function changedPair(
  { number, pair }: ComparedPair,
  side: PairSide,
  id: string,
): ComparedPair {
  const changed = { ...pair, [side]: id };
  return { number: number + 1, pair: changed, topicIndex: 0, value: pairValue(changed) };
}

export function comparedDocument(id: string | null): FamilyDocument | null {
  return openDocuments().find((each) => each.id === id) ?? null;
}

export function comparedPair(value: string): ComparedPair {
  const known = new Set(openDocuments().map(({ id }) => id));
  const [first = null, second = null] = value.split(VALUE_SEPARATOR).filter((id) => known.has(id));
  return { number: 0, pair: { first, second }, topicIndex: 0, value };
}

export function comparedTopics({ first, second }: DocumentPair): ReadonlyArray<Disagreement> {
  return first == null || second == null ? [] : disagreementsBetween(first, second);
}

export function pairValue({ first, second }: DocumentPair): string {
  return [first, second].filter((id) => id != null).join(VALUE_SEPARATOR);
}

export function readingIn(topic: Disagreement | undefined, id: string | null): Reading | null {
  return topic?.readings.find(({ documentId }) => documentId === id) ?? null;
}

function openDocuments(): ReadonlyArray<FamilyDocument> {
  return shownDocuments().filter((document) => !isLockedDocument(document));
}

export type ComparedPair = {
  number: number;
  pair: DocumentPair;
  topicIndex: number;
  value: string;
};

type DocumentPair = Record<PairSide, string | null>;

import type { FactValue } from '#source/client/tree-changes/change-types';
import type { WrittenDate } from '#source/client/tree-changes/written-date';
import { Proof } from '#source/client/family/family-types';
import { textWithoutPlaces } from '#source/client/panel/text-without-places';
import { placeIn } from '#source/client/scenes/timeline/timeline-facts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { shortPlaceText } from '#source/client/texts/place-texts';
import { dateWords, fullPlaceText } from '#source/client/texts/written-fact-texts';
import { FactField } from '#source/client/tree-changes/change-types';
import { emptyFact } from '#source/client/tree-changes/person-facts';
import { writtenDateOrNull } from '#source/client/tree-changes/written-date';

const EDGE_PATTERN = /^[\s,;:]+|[\s,;:]+$/gu;
const OPENING_PATTERN = /\(/gu;
const PART_SEPARATOR = ', ';

export function factFrom(
  field: FactField,
  written: WrittenFact,
  { before, defaultSource, today }: WritingContext,
): FactValue | null {
  const isSameDate = before != null && readFact(before).date === written.date;
  const date = isSameDate
    ? { card: bareCard(before.card), text: written.date }
    : newDateOrNull(written.date, today);
  if (date == null) {
    return null;
  }
  const fact = factText(field, written, date.text);
  if (fact.length === 0) {
    return emptyFact;
  }
  const { place, proof } = written;
  const isTold = proof === Proof.FAMILY;
  const told = isTold ? defaultSource : '';
  const source = written.source || told;
  return {
    card: cardOf(field, date.card),
    place: fullPlaceText(place),
    proof,
    text: source.length === 0 ? fact : `${fact} (${source})`,
  };
}

export function isSameWritten(one: WrittenFact, other: WrittenFact): boolean {
  return partsOf(one) === partsOf(other);
}

export function readFact({ card, place, proof, text }: FactValue): WrittenFact {
  if (text.length === 0) {
    return cardFact(card, place, proof);
  }
  const { fact, note } = splitSource(text);
  const shownPlace = writtenPlace(place, fact);
  const places = shownPlace.length === 0 ? [] : [fullPlaceText(shownPlace)];
  const withoutPlace = textWithoutPlaces(fact.trim(), places);
  const date = startDate(withoutPlace);
  const toldProof = panelCopy.isToldByFamily(text) ? Proof.FAMILY : null;
  return {
    date,
    details: withoutPlace.slice(date.length).replaceAll(EDGE_PATTERN, ''),
    place: shownPlace,
    proof: proof ?? toldProof,
    source: note.trim(),
  };
}

function bareCard(card: string): string {
  return card.replace(dateWords.born(''), '');
}

function cardFact(card: string, place: string, proof: Proof | null): WrittenFact {
  return {
    date: dateOfCard(card),
    details: '',
    place: shortPlaceText(place),
    proof: proof ?? Proof.FAMILY,
    source: '',
  };
}

function cardOf(field: FactField, date: string): string {
  const cards = {
    [FactField.BAPTISM]: '',
    [FactField.BIRTH]: date.length === 0 ? '' : dateWords.born(date),
    [FactField.DEATH]: date,
    [FactField.MARRIAGE]: '',
  } satisfies Record<FactField, string>;
  return cards[field];
}

function isBalanced(text: string): boolean {
  return text.split('(').length === text.split(')').length;
}

function newDateOrNull(date: string, today: Date): WrittenDate | null {
  return date.length === 0 ? { card: '', text: '' } : writtenDateOrNull(date, today);
}

function dateOfCard(card: string): string {
  const date = bareCard(card);
  return date.startsWith('~') ? dateWords.around(date.slice(1)) : date;
}

function factText(field: FactField, { details, place }: WrittenFact, date: string): string {
  const shortPlace = shortPlaceText(place);
  const isPlaceAlone = field === FactField.BIRTH && date.length + details.length === 0;
  const isNative = isPlaceAlone && place.length > 0;
  const shownPlace = isNative ? dateWords.native(shortPlace) : shortPlace;
  return [date, details.includes(shortPlace) ? '' : shownPlace, details]
    .filter((part) => part.length > 0)
    .join(PART_SEPARATOR);
}

function partsOf({ date, details, place, proof, source }: WrittenFact): string {
  return JSON.stringify([date, details, place, proof, source]);
}

function sourceStart(text: string): number {
  const starts = [...text.matchAll(OPENING_PATTERN)].map(({ index }) => index);
  return starts.findLast((start) => isBalanced(text.slice(start))) ?? starts.at(0) ?? -1;
}

function splitSource(text: string): SplitFact {
  const start = text.endsWith(')') ? sourceStart(text) : -1;
  return start === -1
    ? { fact: text, note: '' }
    : { fact: text.slice(0, start), note: text.slice(start + 1, -1) };
}

function startDate(text: string): string {
  const [date = ''] = dateWords.startPattern.exec(text) ?? [];
  return date;
}

function writtenPlace(place: string, fact: string): string {
  return place.length === 0 ? placeIn(fact) : shortPlaceText(place);
}

type SplitFact = { fact: string; note: string };

type WritingContext = { before: FactValue | null; defaultSource: string; today: Date };

export type WrittenFact = {
  date: string;
  details: string;
  place: string;
  proof: Proof | null;
  source: string;
};

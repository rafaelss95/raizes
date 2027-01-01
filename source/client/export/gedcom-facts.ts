import type { GedcomNode } from '#source/client/export/gedcom-lines';
import type { SourceList } from '#source/client/export/gedcom-sources';
import type { FamilyDocument, Person, PersonPlace } from '#source/client/family/family-types';
import { gedcomDate } from '#source/client/export/gedcom-dates';
import { gedcomNode, gedcomText } from '#source/client/export/gedcom-lines';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { readableDocuments } from '#source/client/family/readable-documents';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { certaintyText, exportTexts } from '#source/client/texts/export-texts';
import { labeledText } from '#source/client/texts/labeled-text';
import { panelCopy } from '#source/client/texts/panel-texts';

const ASIDE_PATTERN = /\((?<aside>.*)\)$/u;
const yearlyFacts = new Set([LifeFact.BAPTISM, LifeFact.DEATH, LifeFact.MARRIAGE]);

export function detailText({ details = [] }: Person, fact: LifeFact): string | undefined {
  return details.find((detail) => detail.fact === fact)?.text;
}

export function eventNodes(event: LifeEvent, sources: SourceList): ReadonlyArray<GedcomNode> {
  const { card = '', fact, person, tag, text = '' } = event;
  const places = (person.places ?? []).filter((place) => place.fact === fact);
  if (text.length === 0 && places.length === 0 && card.length === 0) {
    return [];
  }
  const certainty = certaintyOf(event, places);
  const date = gedcomDate({ card, isProbable: certainty === Proof.PROBABLE, text });
  const [place, ...otherPlaces] = places;
  const children = [
    date.length === 0 ? [] : [gedcomNode('DATE', date)],
    place == null ? [] : [gedcomNode('PLAC', place.place)],
    citations(event, certainty, sources),
    [gedcomText('NOTE', eventNote(text, certainty, otherPlaces))],
  ].flat();
  return [gedcomNode(tag, '', children)];
}

function certaintyOf(
  { person, proof = null, text = '' }: LifeEvent,
  places: ReadonlyArray<PersonPlace>,
): Proof | null {
  if (places.some(({ isProbable }) => isProbable === true)) {
    return Proof.PROBABLE;
  }
  const isTold = person.proof === Proof.FAMILY || panelCopy.isToldByFamily(text);
  return proof ?? (isTold ? Proof.FAMILY : null);
}

function citations(
  event: LifeEvent,
  certainty: Proof | null,
  sources: SourceList,
): ReadonlyArray<GedcomNode> {
  const { text = '' } = event;
  const documents = readableDocuments().filter((document) => isRecordOf(document, event));
  if (documents.length > 0) {
    return documents.map((document) => sources.documentCitation(document, certainty));
  }
  const aside = ASIDE_PATTERN.exec(text)?.groups?.aside ?? text;
  return certainty == null ? [] : [sources.generalCitation(certainty, aside)];
}

function eventNote(
  text: string,
  certainty: Proof | null,
  otherPlaces: ReadonlyArray<PersonPlace>,
): string {
  const isProbable = certainty === Proof.PROBABLE;
  return [
    isProbable ? exportTexts.probableFact : [],
    text.length === 0 ? [] : text,
    otherPlaces.map(({ place }) => labeledText(exportTexts.otherPlace, place)),
    certaintyText(certainty),
  ]
    .flat()
    .join('\n');
}

function isRecordOf(document: FamilyDocument, { card, fact, owners, text }: LifeEvent): boolean {
  const { kind, ownerIds, year } = document;
  if (kind !== exportTexts.documentKinds[fact]) {
    return false;
  }
  const date = yearlyFacts.has(fact) ? readFactDate(text, card) : null;
  const isSameYear = date == null || String(date.year) === year;
  return isSameYear && owners.every((owner) => ownerIds.includes(owner));
}

export type LifeEvent = {
  card?: string | undefined;
  fact: LifeFact;
  owners: ReadonlyArray<string>;
  person: Person;
  proof?: Proof | null | undefined;
  tag: string;
  text?: string | undefined;
};

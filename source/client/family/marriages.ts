import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type {
  FamilyDocument,
  MarriageRecord,
  Person,
  PersonPlace,
} from '#source/client/family/family-types';
import type { ToldMarriage } from '#source/client/family/told-marriages';
import { family, isGuest, personOf } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { partnerKinWord } from '#source/client/family/kinship';
import { firstName } from '#source/client/family/names';
import { areFormerSpouses, childIds, partnerIds } from '#source/client/family/relatives';
import { toldMarriageOf, toldMarriages } from '#source/client/family/told-marriages';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { marriageListTexts, withYear } from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const DATE_PART_LENGTH = 2;
const LEAST_COUNT = 2;
const YEAR_PATTERN = /\b\d{4}\b/u;

export function childrenOutsideMarriages(
  { children }: Person,
  marriages: ReadonlyArray<Marriage>,
): ReadonlyArray<string> {
  const told = new Set(marriages.flatMap((marriage) => marriage.childIds));
  return children.filter((id) => !told.has(id));
}

export function marriagesOf(person: Person): ReadonlyArray<Marriage> {
  const { hasClosedMarriages = false, id, marriages = [] } = person;
  const partners = partnerIds(id);
  const partnerMarriages = partners.map((partnerId) => {
    const record = marriages.find((each) => each.partnerId === partnerId);
    return partnerMarriage(person, partnerId, record ?? {});
  });
  const told = marriages.flatMap((record) =>
    record.name == null
      ? partnerMarriages.filter(({ partnerId }) => partnerId === record.partnerId)
      : [unlistedMarriage(record, record.name)],
  );
  const untold = partnerMarriages.filter((marriage) => !told.includes(marriage));
  const all = [
    told,
    untold.filter(({ partnerId }) => isFormer(id, partnerId)),
    untold.filter(({ partnerId }) => !isFormer(id, partnerId)),
  ].flat();
  return hasClosedMarriages || all.length < LEAST_COUNT || isClosedToGuest([id, ...partners])
    ? []
    : withLabels(inOrder(all));
}

export function marriagesOutsideList(
  { id }: Person,
  marriages: ReadonlyArray<Marriage>,
): ReadonlyArray<ToldMarriage> {
  const listed = new Set(marriages.map(({ text }) => text));
  return marriages.length === 0 ? [] : toldMarriages(id).filter(({ text }) => !listed.has(text));
}

export function recordsWithoutPage({ marriages = [] }: Person): ReadonlyArray<NamedRecord> {
  return marriages.flatMap((record) =>
    record.name == null ? [] : [{ ...record, name: record.name }],
  );
}

function deathOf(id: string): KnownDeath | null {
  const { death, shortDeath } = personOf(id);
  const date = readFactDate(death, shortDeath);
  if (date == null || date.isApproximate || date.day === 0) {
    return null;
  }
  const { day, month, year } = date;
  const parts = [day, month].map((part) => String(part).padStart(DATE_PART_LENGTH, '0'));
  return { id, order: [year, ...parts.toReversed()].join('-'), text: [...parts, year].join('/') };
}

function documentIdsOf(id: string, partnerId: string): ReadonlyArray<string> {
  const { documents } = family();
  const isOfCouple = (document: FamilyDocument): boolean =>
    document.kind === panelCopy.marriage &&
    [id, partnerId].every((each) => each === document.personId || each === document.partnerId);
  return documents.flatMap((document) => (isOfCouple(document) ? [document.id] : []));
}

function endOf(id: string, partnerId: string): string | null {
  if (areFormerSpouses(id, partnerId)) {
    return marriageListTexts.endedBySeparation;
  }
  const deceased = [id, partnerId].filter((each) => personOf(each).isDeceased === true);
  const deaths = deceased.flatMap((each) => deathOf(each) ?? []);
  const [first] = deaths.toSorted((one, other) => one.order.localeCompare(other.order));
  if (deceased.length === 0) {
    return null;
  }
  return first == null || deaths.length < deceased.length
    ? marriageListTexts.unknownEnd
    : marriageListTexts.endedByDeath(firstName(first.id), first.text);
}

function inOrder(marriages: ReadonlyArray<UnlabeledMarriage>): ReadonlyArray<UnlabeledMarriage> {
  return marriages.some(({ year }) => year == null)
    ? marriages
    : marriages.toSorted((one, other) => (one.year ?? 0) - (other.year ?? 0));
}

function isClosedToGuest(ids: ReadonlyArray<string>): boolean {
  return isGuest() && ids.some((id) => personOf(id).isDeceased !== true);
}

function isFormer(id: string, partnerId: string | null): boolean {
  return partnerId != null && areFormerSpouses(id, partnerId);
}

function partnerMarriage(
  person: Person,
  partnerId: string,
  record: MarriageRecord,
): UnlabeledMarriage {
  const { id, partner } = person;
  const { documentIds = documentIdsOf(id, partnerId), end = endOf(id, partnerId) } = record;
  const { isChildless = false, note = null, otherChildren = [] } = record;
  const { name, partner: otherPartner } = personOf(partnerId);
  const isEnded = areFormerSpouses(id, partnerId);
  const { places, proof, text } = toldMarriage(id, partnerId);
  const ofPartner = new Set(childIds(partnerId));
  return {
    childIds: person.children.filter((childId) => ofPartner.has(childId)),
    documentIds,
    end,
    isChildless,
    isUnion: partner === partnerId || otherPartner === id,
    name,
    note,
    otherChildren,
    partnerId,
    partnerWord: isEnded ? partnerKinWord(id, partnerId) : null,
    places,
    proof,
    text,
    year: yearIn(text),
  };
}

function toldMarriage(id: string, partnerId: string): PlacedMarriage {
  const told = toldMarriageOf(id, partnerId);
  if (told == null) {
    return { places: [], proof: null, text: '' };
  }
  const { fact, person, proof, text } = told;
  const places = (person.places ?? []).flatMap((place) =>
    place.fact === fact ? [{ ...place, label: panelCopy.marriage }] : [],
  );
  return { places, proof, text };
}

function unlistedMarriage(record: MarriageRecord, name: string): UnlabeledMarriage {
  const { date = '', documentIds = [], end = marriageListTexts.unknownEnd, place } = record;
  const { note = null, otherChildren = [], proof = null } = record;
  const { marriage: label } = panelCopy;
  const isProbable = proof === Proof.PROBABLE;
  return {
    childIds: [],
    documentIds,
    end,
    isChildless: record.isChildless === true,
    isUnion: false,
    name,
    note,
    otherChildren,
    partnerId: null,
    partnerWord: null,
    places: place == null ? [] : [{ fact: LifeFact.MARRIAGE, isProbable, label, place }],
    proof,
    text: date,
    year: yearIn(date),
  };
}

function withLabels(marriages: ReadonlyArray<UnlabeledMarriage>): ReadonlyArray<Marriage> {
  let order = 0;
  return marriages.map((marriage) => {
    const { isUnion, proof, year } = marriage;
    order += isUnion ? 0 : 1;
    const name = isUnion ? marriageListTexts.union : marriageListTexts.order(order);
    return Object.assign(structuredClone(marriage), {
      label: withYear(name, year, proof === Proof.PROBABLE),
    });
  });
}

function yearIn(text: string): number | null {
  const [year] = YEAR_PATTERN.exec(text) ?? [];
  return year == null ? null : numberFrom(year);
}

type KnownDeath = { id: string; order: string; text: string };

type LabeledMarriage = { label: string };

export type Marriage = LabeledMarriage & UnlabeledMarriage;

type NamedMarriage = { name: string };

export type NamedRecord = MarriageRecord & NamedMarriage;

type PlacedMarriage = { places: ReadonlyArray<PersonPlace>; proof: Proof | null; text: string };

type UnlabeledMarriage = {
  childIds: ReadonlyArray<string>;
  documentIds: ReadonlyArray<string>;
  end: string | null;
  isChildless: boolean;
  isUnion: boolean;
  name: string;
  note: string | null;
  otherChildren: ReadonlyArray<string>;
  partnerId: string | null;
  partnerWord: string | null;
  places: ReadonlyArray<PersonPlace>;
  proof: Proof | null;
  text: string;
  year: number | null;
};

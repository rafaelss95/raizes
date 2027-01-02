import type {
  Person,
  PersonPlace,
  Relationship,
  RelationshipOutsideTree,
} from '#source/client/family/family-types';
import type { ToldMarriage } from '#source/client/family/told-marriages';
import { readFactDate } from '#source/client/family/fact-dates';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { family, isGuest, personOf } from '#source/client/family/family-store';
import { LifeFact, Proof, RelationshipKind } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { partnerKinWord } from '#source/client/family/kinship';
import { firstName } from '#source/client/family/names';
import {
  areCompanions,
  areFormerSpouses,
  childIds,
  partnerIds,
} from '#source/client/family/relatives';
import { toldMarriageOf, toldMarriages } from '#source/client/family/told-marriages';
import { momentIn, yearOf } from '#source/client/family/written-moment';
import { marriageListTexts, withYear } from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const DATE_PART_LENGTH = 2;
const LEAST_COUNT = 2;
const marriageDocuments = rememberedByFamily(() => {
  const owned = family().documents.flatMap(({ id, kind, ownerIds }) =>
    kind === panelCopy.marriage
      ? [...new Set(ownerIds)].map((ownerId) => ({ id, ownerId, ownerIds }))
      : [],
  );
  return groupedBy(owned, ({ ownerId }) => ownerId);
});

export function childrenOutsideMarriages(
  { children }: Person,
  marriages: ReadonlyArray<Marriage>,
): ReadonlyArray<string> {
  const told = new Set(marriages.flatMap((marriage) => marriage.childIds));
  return children.filter((id) => !told.has(id));
}

export function marriagesOf(person: Person): ReadonlyArray<Marriage> {
  const { hasClosedMarriages = false, id, relationships } = person;
  const partners = partnerIds(id);
  const own = relationships.flatMap((relationship) => {
    if (relationship.name != null) {
      return [outsideMarriage(relationship)];
    }
    const { partnerId } = relationship;
    return partners.includes(partnerId) ? [partnerMarriage(person, partnerId, relationship)] : [];
  });
  const told = new Set(own.map(({ partnerId }) => partnerId));
  const toldByPartner = partners.flatMap((partnerId) =>
    told.has(partnerId) ? [] : [partnerMarriage(person, partnerId)],
  );
  const all = [own, toldByPartner].flat();
  const isToldElsewhere =
    all.length < LEAST_COUNT && all.every(({ partnerId }) => partnerId != null);
  return hasClosedMarriages || isToldElsewhere || isClosedToGuest([id, ...partners])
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

export function marriagesOutsideTree({
  relationships,
}: Person): ReadonlyArray<RelationshipOutsideTree> {
  return relationships.filter((relationship) => relationship.name != null);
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
  const documents = marriageDocuments().get(id) ?? [];
  return documents.flatMap((document) =>
    document.ownerIds.includes(partnerId) ? [document.id] : [],
  );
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

function outsideEnd({ kind }: RelationshipOutsideTree): string {
  const isSeparated = kind === RelationshipKind.FORMER_SPOUSE;
  return isSeparated ? marriageListTexts.endedBySeparation : marriageListTexts.unknownEnd;
}

function partnerMarriage(
  person: Person,
  partnerId: string,
  relationship: Partial<Relationship> = {},
): UnlabeledMarriage {
  const { id } = person;
  const { documentIds = documentIdsOf(id, partnerId), end = endOf(id, partnerId) } = relationship;
  const { isChildless = false, note = null, otherChildren = [] } = relationship;
  const isEnded = areFormerSpouses(id, partnerId);
  const { places, proof, text } = toldMarriage(id, partnerId);
  const ofPartner = new Set(childIds(partnerId));
  return {
    childIds: person.children.filter((childId) => ofPartner.has(childId)),
    documentIds,
    end,
    isChildless,
    isUnion: areCompanions(id, partnerId),
    name: personOf(partnerId).name,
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

function outsideMarriage(relationship: RelationshipOutsideTree): UnlabeledMarriage {
  const { date = '', documentIds = [], end = outsideEnd(relationship), name } = relationship;
  const { isChildless = false, kind, note = null, otherChildren = [] } = relationship;
  const { place, proof = null } = relationship;
  const { marriage: label } = panelCopy;
  const isProbable = proof === Proof.PROBABLE;
  return {
    childIds: [],
    documentIds,
    end,
    isChildless,
    isUnion: kind === RelationshipKind.COMPANION,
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
  const isSingle = marriages.length < LEAST_COUNT;
  let order = 0;
  return marriages.map((marriage) => {
    const { isUnion, proof, year } = marriage;
    order += isUnion ? 0 : 1;
    const numbered = isSingle ? panelCopy.marriage : marriageListTexts.order(order);
    const name = isUnion ? marriageListTexts.union : numbered;
    return Object.assign(structuredClone(marriage), {
      label: withYear(name, year, proof === Proof.PROBABLE),
    });
  });
}

function yearIn(text: string): number | null {
  const moment = momentIn(text);
  return moment == null ? null : yearOf(moment);
}

type KnownDeath = { id: string; order: string; text: string };

type LabeledMarriage = { label: string };

export type Marriage = LabeledMarriage & UnlabeledMarriage;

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

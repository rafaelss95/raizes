import type { GedcomNode } from '#source/client/export/gedcom-lines';
import type { SourceList } from '#source/client/export/gedcom-sources';
import type { Relationship, RelationshipOutsideTree } from '#source/client/family/family-types';
import type { ToldMarriage } from '#source/client/family/told-marriages';
import { gedcomDate } from '#source/client/export/gedcom-dates';
import { eventNodes } from '#source/client/export/gedcom-facts';
import {
  gedcomNode,
  gedcomPointer,
  gedcomRecord,
  gedcomText,
} from '#source/client/export/gedcom-lines';
import { family, personOf } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { marriagesOutsideTree } from '#source/client/family/marriages';
import { readableDocuments } from '#source/client/family/readable-documents';
import {
  areCompanions,
  areFormerSpouses,
  isFemale,
  parentIds,
  partnerIds,
} from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { certaintyText, exportTexts } from '#source/client/texts/export-texts';
import { labeledText } from '#source/client/texts/labeled-text';
import { endLine, marriageListTexts } from '#source/client/texts/marriage-list-texts';

const HUSBAND_TAG = 'HUSB';
const KEY_SEPARATOR = ' ';
const WIFE_TAG = 'WIFE';

export function coupleRecord(
  couple: Couple,
  personIds: ReadonlyMap<string, string>,
  sources: SourceList,
): GedcomNode {
  const { childIds, id, record } = couple;
  const pointerTo = (tag: string, personId: string): ReadonlyArray<GedcomNode> => {
    const pointer = personIds.get(personId);
    return pointer == null ? [] : [gedcomPointer(tag, pointer)];
  };
  const told = record == null ? marriageOf(couple) : null;
  const roles = partnerRoles(couple);
  const partners = roles.map(({ partnerId }) => partnerId);
  return gedcomRecord(
    'FAM',
    id,
    [
      roles.flatMap(({ partnerId, tag }) => pointerTo(tag, partnerId)),
      childIds.flatMap((childId) => pointerTo('CHIL', childId)),
      told == null ? [] : eventNodes({ ...told, owners: partners, tag: 'MARR' }, sources),
      record == null ? [] : recordNodes(record, sources),
      [coupleNotes(partners), recordNotes(partners, record)]
        .flat()
        .map((note) => gedcomText('NOTE', note)),
    ].flat(),
  );
}

export function couplesOfFamily(): ReadonlyArray<Couple> {
  const couples = new Map<string, MutableCouple>();
  const coupleOf = (partners: ReadonlyArray<string>): MutableCouple => {
    const key = partners.toSorted().join(KEY_SEPARATOR);
    const id = `F${String(couples.size + 1)}`;
    const couple = couples.get(key) ?? { childIds: [], id, partnerIds: partners, record: null };
    couples.set(key, couple);
    return couple;
  };
  const { people } = family();
  for (const { id } of people) {
    const parents = parentIds(id);
    if (parents.length > 0) {
      coupleOf(parents).childIds.push(id);
    }
  }
  for (const { id } of people) {
    for (const partnerId of partnerIds(id)) {
      coupleOf([id, partnerId]);
    }
  }
  const known = [...couples.values()];
  const others = people.flatMap((person) =>
    marriagesOutsideTree(person).map((record) => ({ person, record })),
  );
  return [
    known,
    others.map(({ person: { id }, record }, index) => ({
      childIds: [],
      id: `F${String(known.length + index + 1)}`,
      partnerIds: [id],
      record,
    })),
  ].flat();
}

export function marriageOf(couple: Couple): ToldMarriage | null {
  const [one, other] = partnerRoles(couple).map(({ partnerId }) => partnerId);
  return one == null || other == null ? null : toldMarriageOf(one, other);
}

function coupleNotes([one, other]: ReadonlyArray<string>): ReadonlyArray<string> {
  if (one == null || other == null) {
    return [];
  }
  return [
    areCompanions(one, other) ? exportTexts.partners : [],
    areFormerSpouses(one, other) ? exportTexts.formerCouple : [],
  ].flat();
}

function isUnion({ kind }: RelationshipOutsideTree): boolean {
  return kind === RelationshipKind.COMPANION;
}

function isWoman(id: string): boolean {
  const { people } = family();
  return isFemale(id) || people.some(({ mother }) => mother === id);
}

function partnerRoles({ partnerIds: partners }: Couple): ReadonlyArray<PartnerRole> {
  const [one, other] = partners;
  if (one == null) {
    return [];
  } else if (other == null) {
    return [{ partnerId: one, tag: isWoman(one) ? WIFE_TAG : HUSBAND_TAG }];
  }
  const [first, second] = isWoman(one) && !isWoman(other) ? [other, one] : [one, other];
  return [
    { partnerId: first, tag: HUSBAND_TAG },
    { partnerId: second, tag: WIFE_TAG },
  ];
}

function recordNodes(
  record: RelationshipOutsideTree,
  sources: SourceList,
): ReadonlyArray<GedcomNode> {
  const { date = '', documentIds = [], place, proof = null } = record;
  const isProbable = proof === Proof.PROBABLE;
  const documents = readableDocuments();
  const cited = documents.filter(({ id }) => documentIds.includes(id));
  const children = [
    date.length === 0 ? [] : gedcomNode('DATE', gedcomDate({ card: date, isProbable, text: date })),
    place == null ? [] : gedcomNode('PLAC', place),
    cited.map((document) => sources.documentCitation(document, proof)),
    gedcomText('NOTE', certaintyText(proof)),
  ].flat();
  return isUnion(record)
    ? [gedcomNode('EVEN', '', [gedcomNode('TYPE', exportTexts.union), ...children])]
    : [gedcomNode('MARR', '', children)];
}

function recordNotes(
  partners: ReadonlyArray<string>,
  record: Couple['record'],
): ReadonlyArray<string> {
  if (record != null) {
    const isFormer = record.kind === RelationshipKind.FORMER_SPOUSE;
    const label = isUnion(record) ? exportTexts.outsideUnion : exportTexts.partnerName;
    return [
      `${labeledText(label, record.name)}.`,
      isUnion(record) ? exportTexts.partners : [],
      isFormer ? exportTexts.formerCouple : [],
      writtenNotes(record),
    ].flat();
  }
  return partners.flatMap((id) =>
    personOf(id).relationships.flatMap((own) =>
      partners.includes(own.partnerId ?? '') ? writtenNotes(own) : [],
    ),
  );
}

function writtenNotes({ end, note, otherChildren = [] }: Relationship): ReadonlyArray<string> {
  return [
    end == null ? [] : endLine(end),
    note ?? [],
    otherChildren.length === 0
      ? []
      : labeledText(marriageListTexts.otherChildren, otherChildren.join('; ')),
  ].flat();
}

export type Couple = {
  childIds: ReadonlyArray<string>;
  id: string;
  partnerIds: ReadonlyArray<string>;
  record: RelationshipOutsideTree | null;
};

type MutableCouple = {
  childIds: string[];
  id: string;
  partnerIds: ReadonlyArray<string>;
  record: null;
};

type PartnerRole = { partnerId: string; tag: string };

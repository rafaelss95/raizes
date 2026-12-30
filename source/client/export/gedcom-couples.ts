import type { GedcomNode } from '#source/client/export/gedcom-lines';
import type { SourceList } from '#source/client/export/gedcom-sources';
import type { MarriageRecord } from '#source/client/family/family-types';
import type { NamedRecord } from '#source/client/family/marriages';
import type { ToldMarriage } from '#source/client/family/told-marriages';
import { gedcomDate } from '#source/client/export/gedcom-dates';
import { eventNodes } from '#source/client/export/gedcom-facts';
import {
  gedcomNode,
  gedcomPointer,
  gedcomRecord,
  gedcomText,
} from '#source/client/export/gedcom-lines';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { recordsWithoutPage } from '#source/client/family/marriages';
import { areFormerSpouses, isFemale, parentIds, partnerIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { certaintyText, exportTexts, labeledText } from '#source/client/texts/export-texts';
import { endLine, marriageListTexts } from '#source/client/texts/marriage-list-texts';

const KEY_SEPARATOR = ' ';

export function coupleRecord(
  couple: Couple,
  personIds: ReadonlyMap<string, string>,
  sources: SourceList,
): GedcomNode {
  const { childIds, husbandId, id, wifeId } = couple;
  const pointerTo = (tag: string, personId: string | null): ReadonlyArray<GedcomNode> => {
    const pointer = personIds.get(personId ?? '');
    return pointer == null ? [] : [gedcomPointer(tag, pointer)];
  };
  const told = couple.record == null ? marriageOf(couple) : null;
  const partners = partnersOf(couple);
  return gedcomRecord(
    'FAM',
    id,
    [
      pointerTo('HUSB', husbandId),
      pointerTo('WIFE', wifeId),
      childIds.flatMap((childId) => pointerTo('CHIL', childId)),
      told == null ? [] : eventNodes({ ...told, owners: partners, tag: 'MARR' }, sources),
      couple.record == null ? [] : recordNodes(couple.record, sources),
      [coupleNotes(partners), recordNotes(couple)].flat().map((note) => gedcomText('NOTE', note)),
    ].flat(),
  );
}

export function couplesOfFamily(): ReadonlyArray<Couple> {
  const couples = new Map<string, MutableCouple>();
  const coupleOf = (husbandId: string | null, wifeId: string | null): MutableCouple => {
    const key = [husbandId ?? '', wifeId ?? ''].toSorted().join(KEY_SEPARATOR);
    const id = `F${String(couples.size + 1)}`;
    const couple = couples.get(key) ?? { childIds: [], husbandId, id, record: null, wifeId };
    couples.set(key, couple);
    return couple;
  };
  const { people } = family();
  for (const { father, id, mother } of people) {
    if (parentIds(id).length === 0) {
      continue;
    }
    coupleOf(knownId(father), knownId(mother)).childIds.push(id);
  }
  for (const { id } of people) {
    for (const partnerId of partnerIds(id)) {
      const [husbandId, wifeId] =
        isFemale(id) && !isFemale(partnerId) ? [partnerId, id] : [id, partnerId];
      coupleOf(husbandId, wifeId);
    }
  }
  const known = [...couples.values()];
  const others = people.flatMap((person) =>
    recordsWithoutPage(person).map((record) => ({ person, record })),
  );
  return [
    known,
    others.map(({ person: { id }, record }, index) => ({
      childIds: [],
      husbandId: isFemale(id) ? null : id,
      id: `F${String(known.length + index + 1)}`,
      record,
      wifeId: isFemale(id) ? id : null,
    })),
  ].flat();
}

export function marriageOf(couple: Couple): ToldMarriage | null {
  const [one, other] = partnersOf(couple);
  return one == null || other == null ? null : toldMarriageOf(one, other);
}

function coupleNotes([one, other]: ReadonlyArray<string>): ReadonlyArray<string> {
  if (one == null || other == null) {
    return [];
  }
  const isUnion = personOf(one).partner === other || personOf(other).partner === one;
  return [
    isUnion ? exportTexts.partners : [],
    areFormerSpouses(one, other) ? exportTexts.formerCouple : [],
  ].flat();
}

function knownId(id: string | undefined): string | null {
  return isKnownPerson(id) ? id : null;
}

function recordNodes(record: NamedRecord, sources: SourceList): ReadonlyArray<GedcomNode> {
  const { date = '', documentIds = [], place, proof = null } = record;
  const isProbable = proof === Proof.PROBABLE;
  const { documents } = family();
  const cited = documents.filter(({ id }) => documentIds.includes(id));
  const children = [
    date.length === 0 ? [] : gedcomNode('DATE', gedcomDate({ card: date, isProbable, text: date })),
    place == null ? [] : gedcomNode('PLAC', place),
    cited.map((document) => sources.documentCitation(document, proof)),
    gedcomText('NOTE', certaintyText(proof)),
  ].flat();
  return [gedcomNode('MARR', '', children)];
}

function recordNotes(couple: Couple): ReadonlyArray<string> {
  const { record } = couple;
  if (record != null) {
    return [`${labeledText(exportTexts.partnerName, record.name)}.`, writtenNotes(record)].flat();
  }
  const partners = partnersOf(couple);
  return partners.flatMap((id) =>
    (personOf(id).marriages ?? []).flatMap((own) =>
      partners.includes(own.partnerId ?? '') ? writtenNotes(own) : [],
    ),
  );
}

function writtenNotes({ end, note, otherChildren = [] }: MarriageRecord): ReadonlyArray<string> {
  return [
    end == null ? [] : endLine(end),
    note ?? [],
    otherChildren.length === 0
      ? []
      : labeledText(marriageListTexts.otherChildren, otherChildren.join('; ')),
  ].flat();
}

function partnersOf({ husbandId, wifeId }: Couple): ReadonlyArray<string> {
  return [husbandId ?? [], wifeId ?? []].flat();
}

export type Couple = {
  childIds: ReadonlyArray<string>;
  husbandId: string | null;
  id: string;
  record: NamedRecord | null;
  wifeId: string | null;
};

type MutableCouple = {
  childIds: string[];
  husbandId: string | null;
  id: string;
  record: null;
  wifeId: string | null;
};

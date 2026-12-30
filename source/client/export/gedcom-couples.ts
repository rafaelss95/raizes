import type { GedcomNode } from '#source/client/export/gedcom-lines';
import type { SourceList } from '#source/client/export/gedcom-sources';
import type { Person, Proof } from '#source/client/family/family-types';
import { eventNodes } from '#source/client/export/gedcom-facts';
import { gedcomPointer, gedcomRecord, gedcomText } from '#source/client/export/gedcom-lines';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { areFormerSpouses, isFemale, parentIds, partnerIds } from '#source/client/family/relatives';
import { exportTexts } from '#source/client/texts/export-texts';

const KEY_SEPARATOR = ' ';
const marriageFacts = [LifeFact.MARRIAGE, LifeFact.LATER_MARRIAGE] as const;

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
  const told = marriageOf(couple);
  const partners = partnersOf(couple);
  return gedcomRecord(
    'FAM',
    id,
    [
      pointerTo('HUSB', husbandId),
      pointerTo('WIFE', wifeId),
      childIds.flatMap((childId) => pointerTo('CHIL', childId)),
      told == null ? [] : eventNodes({ ...told, owners: partners, tag: 'MARR' }, sources),
      coupleNotes(partners).map((note) => gedcomText('NOTE', note)),
    ].flat(),
  );
}

export function couplesOfFamily(): ReadonlyArray<Couple> {
  const couples = new Map<string, MutableCouple>();
  const coupleOf = (husbandId: string | null, wifeId: string | null): MutableCouple => {
    const key = [husbandId ?? '', wifeId ?? ''].toSorted().join(KEY_SEPARATOR);
    const id = `F${String(couples.size + 1)}`;
    const couple = couples.get(key) ?? { childIds: [], husbandId, id, wifeId };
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
  return [...couples.values()];
}

export function marriageOf(couple: Couple): ToldMarriage | null {
  const [first, second] = partnersOf(couple).map((id) => ({ id, told: toldMarriages(id) }));
  if (first == null || second == null) {
    return null;
  }
  const shared = first.told.find(({ text }) => second.told.some((other) => other.text === text));
  const [own = null] = [first, second].flatMap(({ id, told }) =>
    partnerIds(id).length === 1 ? told : [],
  );
  return shared ?? own;
}

export function toldMarriages(id: string): ReadonlyArray<ToldMarriage> {
  const person = personOf(id);
  const { details = [], marriage, marriageProof = null } = person;
  const written =
    marriage == null
      ? []
      : [{ fact: LifeFact.MARRIAGE, person, proof: marriageProof, text: marriage }];
  const told = marriageFacts.flatMap((fact) =>
    details.flatMap((detail) =>
      detail.fact === fact ? [{ fact, person, proof: null, text: detail.text }] : [],
    ),
  );
  return [written, told].flat();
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

function partnersOf({ husbandId, wifeId }: Couple): ReadonlyArray<string> {
  return [husbandId ?? [], wifeId ?? []].flat();
}

export type Couple = {
  childIds: ReadonlyArray<string>;
  husbandId: string | null;
  id: string;
  wifeId: string | null;
};

type MutableCouple = {
  childIds: string[];
  husbandId: string | null;
  id: string;
  wifeId: string | null;
};

type ToldMarriage = { fact: LifeFact; person: Person; proof: Proof | null; text: string };

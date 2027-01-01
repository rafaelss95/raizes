import type { Person, RelationshipOutsideTree } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { marriagesOutsideTree } from '#source/client/family/marriages';
import { areCompanions, partnerIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';

const YEAR_PATTERN = /\b\d{4}\b/u;

export function personUnions(person: Person): ReadonlyArray<PersonUnion> {
  const { id, relationships } = person;
  const treeUnions = partnerIds(id).map((partnerId) => {
    const told = toldMarriageOf(id, partnerId);
    const own = relationships.find((relationship) => relationship.partnerId === partnerId);
    return {
      isProbable: told?.proof === Proof.PROBABLE,
      isWedding: !areCompanions(id, partnerId),
      name: personOf(partnerId).name,
      otherChildren: own?.otherChildren ?? [],
      partnerId,
      year: yearIn(told?.text),
    };
  });
  const outsideUnions = marriagesOutsideTree(person).map((relationship) =>
    outsideUnion(relationship),
  );
  return [treeUnions, outsideUnions].flat();
}

function outsideUnion(relationship: RelationshipOutsideTree): PersonUnion {
  const { date, kind, name, otherChildren = [], proof } = relationship;
  return {
    isProbable: proof === Proof.PROBABLE,
    isWedding: kind !== RelationshipKind.COMPANION,
    name,
    otherChildren,
    partnerId: null,
    year: yearIn(date),
  };
}

function yearIn(text = ''): string {
  return YEAR_PATTERN.exec(text)?.at(0) ?? '';
}

export type PersonUnion = {
  isProbable: boolean;
  isWedding: boolean;
  name: string;
  otherChildren: ReadonlyArray<string>;
  partnerId: string | null;
  year: string;
};

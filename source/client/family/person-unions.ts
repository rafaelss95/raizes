import type { Person, RelationshipOutsideTree } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { marriagesOutsideTree } from '#source/client/family/marriages';
import { areCompanions, partnerIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { momentIn } from '#source/client/family/written-moment';
import { yearText } from '#source/client/texts/written-moment-texts';

export function personUnions(person: Person): ReadonlyArray<PersonUnion> {
  const { id, relationships } = person;
  const byPartner = groupedBy(relationships, ({ partnerId }) => partnerId);
  const treeUnions = partnerIds(id).map((partnerId) => {
    const told = toldMarriageOf(id, partnerId);
    const own = byPartner.get(partnerId)?.at(0);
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
  const moment = momentIn(text);
  return moment == null ? '' : yearText(moment);
}

export type PersonUnion = {
  isProbable: boolean;
  isWedding: boolean;
  name: string;
  otherChildren: ReadonlyArray<string>;
  partnerId: string | null;
  year: string;
};

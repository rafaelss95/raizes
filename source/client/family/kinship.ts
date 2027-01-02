import type { BloodRelation } from '#source/client/family/blood-kinship';
import type { PathStep } from '#source/client/family/kinship-path';
import type { Kinship } from '#source/client/texts/kinship-words';
import { isViewer } from '#source/client/app/viewer';
import { BloodKind, bloodRelation } from '#source/client/family/blood-kinship';
import { Heading, pathBetween } from '#source/client/family/kinship-path';
import { firstName } from '#source/client/family/names';
import {
  areCompanions,
  areFormerSpouses,
  byGender,
  childIds,
  isFemale,
  parentIds,
  partnerIds,
} from '#source/client/family/relatives';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipTitle, plainKinship } from '#source/client/texts/kinship-words';

const formerPartnerWords = new Map([
  [BloodKind.CHILD, kinshipCopy.formerChildInLaw],
  [BloodKind.SIBLING, kinshipCopy.formerSiblingInLaw],
]);
const partnerWords = new Map([
  [BloodKind.CHILD, kinshipCopy.childInLaw],
  [BloodKind.PARENT, kinshipCopy.stepparent],
  [BloodKind.SIBLING, kinshipCopy.siblingInLaw],
]);

export function kinshipLabel(rootId: string, id: string): string {
  return kinshipTitle(kinshipOf(rootId, id));
}

export function kinshipOf(rootId: string, id: string): Kinship {
  if (id === rootId) {
    return plainKinship(isViewer(id) ? kinshipCopy.viewer : kinshipCopy.root);
  }
  if (partnerIds(rootId).includes(id)) {
    return plainKinship(partnerKinWord(rootId, id));
  }
  return bloodRelation(rootId, id)?.kinship ?? kinshipByMarriage(rootId, id);
}

export function kinshipWithName(rootId: string, id: string): string {
  const kinship = kinshipOf(rootId, id);
  const label = kinshipTitle(kinship);
  const bridge = [partnerIds(id), childIds(id)].flat().find((relative) => {
    const ofBridge = kinshipOf(rootId, relative);
    return [true, false].some((isOfWoman) =>
      kinship.word.endsWith(kinshipCopy.ofPersonEnding(isOfWoman, ofBridge)),
    );
  });
  if (bridge == null || parentIds(rootId).includes(bridge)) {
    return label;
  }
  const isLong = kinshipCopy.hasBridge(kinshipOf(rootId, bridge));
  return kinshipCopy.withName(label, isLong, firstName(bridge));
}

function kinshipThrough(rootId: string, middle: string, beginning: Kinship | null): Kinship {
  const rest = kinshipOf(rootId, middle);
  return beginning == null || !kinshipCopy.isNamed(rest)
    ? plainKinship(kinshipCopy.relativeByMarriage)
    : kinshipCopy.ofPerson(beginning, isFemale(middle), rest);
}

function kinshipByMarriage(rootId: string, id: string): Kinship {
  return (
    partnerOfRelative(rootId, id) ??
    stepchildKinship(rootId, id) ??
    relativeOfPartner(rootId, id) ??
    relativeByMarriage(rootId, id)
  );
}

export function partnerKinWord(fromId: string, id: string): string {
  if (areFormerSpouses(fromId, id)) {
    return kinshipCopy.formerSpouse;
  }
  return byGender(id, areCompanions(fromId, id) ? kinshipCopy.companion : kinshipCopy.spouse);
}

function partnerOfRelative(rootId: string, id: string): Kinship | null {
  const relative = partnerIds(id)
    .map((partner) => ({ partner, relation: bloodRelation(rootId, partner) }))
    .find(({ relation }) => relation != null);
  if (relative?.relation == null) {
    return null;
  }
  const { partner, relation } = relative;
  const words = areFormerSpouses(partner, id) ? formerPartnerWords : partnerWords;
  const known = words.get(relation.kind);
  return known == null
    ? kinshipCopy.ofPerson(
        plainKinship(partnerKinWord(partner, id)),
        isFemale(partner),
        relation.kinship,
      )
    : plainKinship(byGender(id, known));
}

function relativeByMarriage(rootId: string, id: string): Kinship {
  const steps = pathBetween(rootId, id);
  const cut = steps.findLastIndex((step) => step.heading === Heading.PARTNER);
  const bridge = steps[cut]?.id;
  const before = steps[cut - 1]?.id;
  if (bridge == null || before == null) {
    return relativeOfRelative(rootId, id, steps);
  }
  if (bridge === id) {
    return kinshipThrough(rootId, before, plainKinship(partnerKinWord(before, id)));
  }
  const relation = bloodRelation(bridge, id);
  return relation == null
    ? relativeOfRelative(rootId, id, steps)
    : kinshipThrough(rootId, bridge, relation.kinship);
}

function relativeOfRelative(rootId: string, id: string, steps: ReadonlyArray<PathStep>): Kinship {
  const bridge = steps.find((step) => step.id !== id && bloodRelation(step.id, id) != null)?.id;
  return bridge == null
    ? plainKinship(kinshipCopy.relative)
    : kinshipThrough(rootId, bridge, bloodRelation(bridge, id)?.kinship ?? null);
}

function relativeOfPartner(rootId: string, id: string): Kinship | null {
  const relative = partnerIds(rootId)
    .map((partner) => ({ partner, relation: bloodRelation(partner, id) }))
    .find(({ relation }) => relation != null);
  if (relative?.relation == null) {
    return null;
  }
  const { partner, relation } = relative;
  return (
    kinshipOfPartner(id, relation, areFormerSpouses(rootId, partner)) ??
    kinshipCopy.ofPerson(
      relation.kinship,
      isFemale(partner),
      plainKinship(partnerKinWord(rootId, partner)),
    )
  );
}

function kinshipOfPartner(id: string, { kind }: BloodRelation, isFormer: boolean): Kinship | null {
  switch (kind) {
    case BloodKind.CHILD:
    case BloodKind.OTHER:
      return null;
    case BloodKind.PARENT:
      return isFormer
        ? plainKinship(byGender(id, kinshipCopy.formerParentInLaw))
        : {
            ...plainKinship(byGender(id, kinshipCopy.parentInLaw)),
            plural: kinshipCopy.parentsInLaw,
          };
    case BloodKind.SIBLING:
      return plainKinship(
        byGender(id, isFormer ? kinshipCopy.formerSiblingInLaw : kinshipCopy.siblingInLaw),
      );
  }
}

function stepchildKinship(rootId: string, id: string): Kinship | null {
  const word = plainKinship(byGender(id, kinshipCopy.stepchild));
  for (const partner of parentIds(id).flatMap((parent) => partnerIds(parent))) {
    if (partner === rootId) {
      return word;
    }
    const relation = bloodRelation(rootId, partner);
    if (relation != null) {
      return kinshipCopy.ofPerson(word, isFemale(partner), relation.kinship);
    }
  }
  return null;
}

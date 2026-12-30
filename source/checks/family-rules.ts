import type { Family, Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function familyProblems({ people }: Family): ReadonlyArray<string> {
  return people.flatMap((person, index) => {
    const place = `Person ${String(index + 1)} of the family data`;
    return [
      hasUnexplainedParents(person) ? `${place} has probable parents without a reason` : [],
      hasUnexplainedPlace(person) ? `${place} has a probable place without a reason` : [],
    ].flat();
  });
}

function hasUnexplainedParents(person: Person): boolean {
  const { father, mother, notes, parentageProof, proof } = person;
  return (
    (father ?? mother) != null &&
    (parentageProof ?? proof) === Proof.PROBABLE &&
    !notes.some((note) => confidenceTexts.isAboutParents(note))
  );
}

function hasUnexplainedPlace({ places = [] }: Person): boolean {
  return places.some(({ isProbable, reason }) => isProbable === true && reason == null);
}

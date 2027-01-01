import type { Person } from '#source/client/family/family-types';

export function openProofs(person: Person, hasMarriage: boolean): Partial<Person> {
  const {
    baptismProof,
    birthProof,
    deathProof,
    marriageProof,
    familyParent,
    parentageEvidence,
    parentageProof,
    strongerParent,
  } = person;
  return {
    ...(baptismProof != null && { baptismProof }),
    ...(birthProof != null && { birthProof }),
    ...(deathProof != null && { deathProof }),
    ...(familyParent != null && { familyParent }),
    ...(hasMarriage && marriageProof != null && { marriageProof }),
    ...(parentageEvidence != null && { parentageEvidence }),
    ...(parentageProof != null && { parentageProof }),
    ...(strongerParent != null && { strongerParent }),
  };
}

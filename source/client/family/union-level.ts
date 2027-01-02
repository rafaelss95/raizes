import type { LinkLevel } from '#source/client/family/link-level';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { levelOf } from '#source/client/family/link-level';
import { marriageProofBetween, weakestOf } from '#source/client/family/path-level';
import { UnionKind, unionKind } from '#source/client/family/union-kind';

export function unionLevel(firstId: string, secondId: string): LinkLevel | null {
  const couple = [firstId, secondId].flatMap((id) => findPerson(id) ?? []);
  const isClosed = isGuest() && couple.some((person) => person.isDeceased !== true);
  if (isClosed || unionKind(firstId, secondId) === UnionKind.UNMARRIED) {
    return null;
  }
  const marriageProof = marriageProofBetween(firstId, secondId);
  return marriageProof == null
    ? weakestOf(couple.map((person) => levelOf(person.proof)))
    : levelOf(marriageProof);
}

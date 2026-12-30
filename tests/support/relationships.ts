import type { Relationship } from '#source/client/family/family-types';
import { RelationshipKind } from '#source/client/family/family-types';

export function companionOf(partnerId: string): Relationship {
  return { kind: RelationshipKind.COMPANION, partnerId };
}

export function formerSpouseOf(partnerId: string): Relationship {
  return { kind: RelationshipKind.FORMER_SPOUSE, partnerId };
}

export function spouseOf(partnerId: string): Relationship {
  return { kind: RelationshipKind.SPOUSE, partnerId };
}

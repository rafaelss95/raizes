import { closestMeeting } from '#source/client/family/blood-kinship';
import { ancestorDepths, descendantDepths, partnerIds } from '#source/client/family/relatives';

export enum KinKind {
  ANCESTOR = 'ancestors',
  AUNT = 'aunts',
  COUSIN = 'cousins',
  DESCENDANT = 'descendants',
  MARRIAGE = 'by-marriage',
  NEPHEW = 'nephews',
  PARTNER = 'partners',
  SELF = 'self',
  SIBLING = 'siblings',
}

const kindOrder = [
  KinKind.SELF,
  KinKind.PARTNER,
  KinKind.SIBLING,
  KinKind.AUNT,
  KinKind.ANCESTOR,
  KinKind.COUSIN,
  KinKind.NEPHEW,
  KinKind.DESCENDANT,
  KinKind.MARRIAGE,
] as const;
const numberedKinds = new Set([KinKind.ANCESTOR, KinKind.AUNT, KinKind.DESCENDANT, KinKind.NEPHEW]);

export function compareKinGroups(one: KinGroup, other: KinGroup): number {
  const byDistance = one.distance === other.distance ? 0 : one.distance - other.distance;
  return byDistance || kindOrder.indexOf(one.kind) - kindOrder.indexOf(other.kind);
}

export function kinGroupOf(rootId: string, id: string): KinGroup {
  if (id === rootId) {
    return { distance: 0, kind: KinKind.SELF, level: 0 };
  }
  const up = ancestorDepths(rootId).get(id) ?? 0;
  if (up > 0) {
    return { distance: up, kind: KinKind.ANCESTOR, level: up };
  }
  const down = descendantDepths(rootId).get(id) ?? 0;
  if (down > 0) {
    return { distance: down, kind: KinKind.DESCENDANT, level: down };
  }
  return partnerIds(rootId).includes(id)
    ? { distance: 1, kind: KinKind.PARTNER, level: 0 }
    : sideGroup(rootId, id);
}

export function kinGroupValue({ kind, level }: KinGroup): string {
  return numberedKinds.has(kind) ? `${kind}-${String(level)}` : kind;
}

function sideGroup(rootId: string, id: string): KinGroup {
  const meeting = closestMeeting(rootId, id);
  if (meeting == null) {
    return { distance: Infinity, kind: KinKind.MARRIAGE, level: 0 };
  }
  const { down, up } = meeting;
  const distance = down + up;
  if (down === 1 && up === 1) {
    return { distance, kind: KinKind.SIBLING, level: 0 };
  }
  if (down === 1) {
    return { distance, kind: KinKind.AUNT, level: up - 1 };
  }
  return up === 1
    ? { distance, kind: KinKind.NEPHEW, level: down - 1 }
    : { distance: 4, kind: KinKind.COUSIN, level: 0 };
}

export type KinGroup = { distance: number; kind: KinKind; level: number };

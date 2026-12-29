import type { GenderWords } from '#source/client/family/relatives';
import {
  ancestorDepths,
  ancestorDepthsWithSiblings,
  byGender,
  descendantDepths,
  parentIds,
} from '#source/client/family/relatives';
import { kinshipCopy } from '#source/client/texts/kinship-texts';

const COUSIN_GENERATION_COUNT = 2;
const PARENT_COUNT = 2;

export enum BloodKind {
  CHILD = 'child',
  OTHER = 'other',
  PARENT = 'parent',
  SIBLING = 'sibling',
}

export function cousinLink(rootId: string, id: string): CousinLink | null {
  const isDirect = ancestorDepths(rootId).has(id) || descendantDepths(rootId).has(id);
  const meeting = isDirect ? null : closestMeeting(rootId, id);
  if (meeting == null || Math.min(meeting.down, meeting.up) < COUSIN_GENERATION_COUNT) {
    return null;
  }
  const { ancestorId, down, up } = meeting;
  return {
    cousin: ancestorOnPath(id, ancestorId, down - COUSIN_GENERATION_COUNT),
    cousinOfRoot: ancestorOnPath(rootId, ancestorId, up - COUSIN_GENERATION_COUNT),
    degree: cousinDegree(down, up),
  };
}

export function bloodKinship(rootId: string, id: string): string | null {
  return bloodRelation(rootId, id)?.label ?? null;
}

export function bloodRelation(rootId: string, id: string): BloodRelation | null {
  return ancestorRelation(rootId, id) ?? descendantRelation(rootId, id) ?? sideRelation(rootId, id);
}

function ancestorOnPath(from: string, target: string, distance: number): string {
  const [id = from] =
    [...ancestorDepths(from)].find(
      ([ancestorId, depth]) =>
        depth === distance &&
        ancestorDepthsWithSiblings(ancestorId).get(target) === COUSIN_GENERATION_COUNT,
    ) ?? [];
  return id;
}

function ancestorRelation(rootId: string, id: string): BloodRelation | null {
  const depth = ancestorDepths(rootId).get(id) ?? 0;
  if (depth === 0) {
    return null;
  }
  const words = kinshipCopy.ancestors[depth - 1];
  return {
    kind: depth === 1 ? BloodKind.PARENT : BloodKind.OTHER,
    label: words == null ? kinshipCopy.distantAncestor(depth) : byGender(id, words),
  };
}

function auntLabel(id: string, words: ReadonlyArray<GenderWords>, degree: number): string {
  const known = words[degree - 1];
  const [first] = words;
  if (known != null || first == null) {
    return known == null ? '' : byGender(id, known);
  }
  return kinshipCopy.distantAunt(byGender(id, first), degree);
}

function closestMeeting(rootId: string, id: string): Meeting | null {
  const fromRoot = ancestorDepthsWithSiblings(rootId);
  const meetings = [...ancestorDepthsWithSiblings(id)].flatMap(([ancestorId, down]) => {
    const up = fromRoot.get(ancestorId) ?? 0;
    return up === 0 || down === 0 ? [] : [{ ancestorId, down, up }];
  });
  return (
    meetings
      .toSorted(
        (one, other) =>
          one.down + one.up - other.down - other.up ||
          Math.max(one.down, one.up) - Math.max(other.down, other.up),
      )
      .at(0) ?? null
  );
}

function cousinLabel(id: string, { down, up }: Meeting): string {
  const degree = cousinDegree(down, up);
  const cousin = byGender(id, kinshipCopy.cousin);
  return degree === 1 ? cousin : kinshipCopy.withDegree(cousin, degree);
}

function cousinDegree(down: number, up: number): number {
  return down + up - COUSIN_GENERATION_COUNT - 1;
}

function descendantRelation(rootId: string, id: string): BloodRelation | null {
  const depth = descendantDepths(rootId).get(id) ?? 0;
  if (depth === 0) {
    return null;
  }
  const words = kinshipCopy.descendants[depth - 1];
  return {
    kind: depth === 1 ? BloodKind.CHILD : BloodKind.OTHER,
    label: words == null ? kinshipCopy.distantDescendant(depth) : byGender(id, words),
  };
}

function isHalfSibling(rootId: string, id: string): boolean {
  const ofRoot = parentIds(rootId);
  const ofPerson = parentIds(id);
  const shared = ofRoot.filter((parent) => ofPerson.includes(parent));
  return shared.length === 1 && ofRoot.length === PARENT_COUNT && ofPerson.length === PARENT_COUNT;
}

function sideRelation(rootId: string, id: string): BloodRelation | null {
  const meeting = closestMeeting(rootId, id);
  if (meeting == null) {
    return null;
  }
  const { down, up } = meeting;
  if (down === 1 && up === 1) {
    const words = isHalfSibling(rootId, id) ? kinshipCopy.halfSibling : kinshipCopy.sibling;
    return { kind: BloodKind.SIBLING, label: byGender(id, words) };
  }
  if (down === 1) {
    return { kind: BloodKind.OTHER, label: auntLabel(id, kinshipCopy.aunts, up - 1) };
  }
  if (up === 1) {
    return { kind: BloodKind.OTHER, label: auntLabel(id, kinshipCopy.nephews, down - 1) };
  }
  return { kind: BloodKind.OTHER, label: cousinLabel(id, meeting) };
}

export type BloodRelation = { kind: BloodKind; label: string };

export type CousinLink = { cousin: string; cousinOfRoot: string; degree: number };

type Meeting = { ancestorId: string; down: number; up: number };

import type { Kinship } from '#source/client/texts/kinship-words';
import {
  ancestorDepths,
  ancestorDepthsWithSiblings,
  byGender,
  descendantDepths,
  parentIds,
} from '#source/client/family/relatives';
import {
  ancestorWords,
  auntWords,
  descendantWords,
  nephewWords,
} from '#source/client/texts/generation-words';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipTitle, plainKinship } from '#source/client/texts/kinship-words';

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
  const kinship = bloodRelation(rootId, id)?.kinship;
  return kinship == null ? null : kinshipTitle(kinship);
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
  return {
    kind: depth === 1 ? BloodKind.PARENT : BloodKind.OTHER,
    kinship: byGender(id, ancestorWords(depth)),
  };
}

export function closestMeeting(rootId: string, id: string): Meeting | null {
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
  return {
    kind: depth === 1 ? BloodKind.CHILD : BloodKind.OTHER,
    kinship: byGender(id, descendantWords(depth)),
  };
}

export function isHalfSibling(rootId: string, id: string): boolean {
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
    return { kind: BloodKind.SIBLING, kinship: plainKinship(byGender(id, words)) };
  }
  if (down === 1) {
    return { kind: BloodKind.OTHER, kinship: byGender(id, auntWords(up - 1)) };
  }
  if (up === 1) {
    return { kind: BloodKind.OTHER, kinship: byGender(id, nephewWords(down - 1)) };
  }
  return { kind: BloodKind.OTHER, kinship: plainKinship(cousinLabel(id, meeting)) };
}

export type BloodRelation = { kind: BloodKind; kinship: Kinship };

export type CousinLink = { cousin: string; cousinOfRoot: string; degree: number };

export type Meeting = { ancestorId: string; down: number; up: number };

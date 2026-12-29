import type { GenderWords } from '#source/client/family/relatives';
import {
  ancestorDepths,
  ancestorDepthsWithSiblings,
  byGender,
  descendantDepths,
  isFemale,
  parentIds,
} from '#source/client/family/relatives';
import { kinshipCopy } from '#source/client/texts/kinship-texts';

const PARENT_COUNT = 2;

export enum BloodKind {
  CHILD = 'child',
  OTHER = 'other',
  PARENT = 'parent',
  SIBLING = 'sibling',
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
        depth === distance && ancestorDepthsWithSiblings(ancestorId).has(target),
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

function cousinLabel(rootId: string, id: string, meeting: Meeting): string {
  const { ancestorId, down, up } = meeting;
  const degree = Math.min(down, up) - 1;
  const grade = degree > 1 ? kinshipCopy.grade(degree) : '';
  const distance = Math.abs(down - up);
  const cousin = `${byGender(id, kinshipCopy.cousin)}${grade}`;
  if (distance === 0) {
    return cousin;
  }
  if (up > down) {
    const elder = ancestorOnPath(rootId, ancestorId, distance);
    return kinshipCopy.ofPerson(cousin, isFemale(elder), bloodKinship(rootId, elder) ?? '');
  }
  const bridge = ancestorOnPath(id, ancestorId, distance);
  const word = distance > PARENT_COUNT ? null : kinshipCopy.descendants[distance - 1];
  const bridgeWord = isFemale(bridge) ? kinshipCopy.cousin.feminine : kinshipCopy.cousin.masculine;
  const label = word == null ? kinshipCopy.farDescendant : byGender(id, word);
  return `${kinshipCopy.ofPerson(label, isFemale(bridge), bridgeWord)}${grade}`;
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
  return { kind: BloodKind.OTHER, label: cousinLabel(rootId, id, meeting) };
}

export type BloodRelation = { kind: BloodKind; label: string };

type Meeting = { ancestorId: string; down: number; up: number };

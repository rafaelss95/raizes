import { family } from '#source/client/family/family-store';
import { isWeakLink } from '#source/client/family/link-level';
import { ancestorDepths, parentIds, partnerIds } from '#source/client/family/relatives';
import { greatest } from '#source/domain/extremes';

const DEPTH_OF_OWN_LINE = 2;

export function hasOwnLine(id: string): boolean {
  return greatest([...ancestorDepths(id).values()]) >= DEPTH_OF_OWN_LINE;
}

export function linesOf(
  baseId: string,
  inherited: ReadonlyArray<string> = [],
  partnerId: string | null = null,
): Lines {
  const people = straightLine(baseId);
  const line = { inherited, partnerId, people };
  const others = people.toReversed().flatMap((id, index, nearestFirst) => {
    const childId = nearestFirst[index - 1];
    const otherId = childId == null ? null : otherParent(childId, id);
    return otherId == null || !hasOwnLine(otherId)
      ? []
      : linesOf(
          otherId,
          [inherited, nearestFirst.slice(0, index).filter((below) => isWeakLink(below))].flat(),
          id,
        );
  });
  return [line, ...others];
}

export function mainPeople(branchId: string): ReadonlyArray<string> {
  const { basePeople = [] } = family().branches.find(({ id }) => id === branchId) ?? {};
  const withParents = basePeople.filter((id) => parentIds(id).length > 0);
  return withParents.length === 0 ? basePeople.slice(0, 1) : withParents;
}

export function otherParent(childId: string, parentId: string): string | null {
  return parentIds(childId).find((id) => id !== parentId) ?? null;
}

export function partnerInBranch(baseId: string): BranchPartner | null {
  const { branches } = family();
  for (const partnerId of partnerIds(baseId)) {
    const branch = branches.find(({ basePeople }) => basePeople.includes(partnerId));
    if (branch != null) {
      return { branchName: branch.name, partnerId };
    }
  }
  return null;
}

function straightLine(baseId: string): ReadonlyArray<string> {
  const people = [baseId];
  for (const id of people) {
    const [next] = parentIds(id);
    if (next != null && !people.includes(next)) {
      people.push(next);
    }
  }
  return people.toReversed();
}

export type BranchPartner = { branchName: string; partnerId: string };

export type Line = {
  inherited: ReadonlyArray<string>;
  partnerId: string | null;
  people: ReadonlyArray<string>;
};

type Lines = ReadonlyArray<Line>;

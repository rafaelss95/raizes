import { Reach } from '#source/client/app/view-state';
import { isKeptByFilters } from '#source/client/controls/tree-matches';
import { allBranchIds, branchesOf } from '#source/client/family/branches';
import {
  childIds,
  coupleIds,
  parentIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { openGenerationCount } from '#source/client/tree/canopy-measures';
import { budKey, chosenBuds, wasClosedEarlier } from '#source/client/tree/canopy-store';
import { LimbKind } from '#source/client/tree/canopy-types';
import { leadsToMatch } from '#source/client/tree/match-limbs';

const lastSiblingLevels = {
  [Reach.COMPLETE]: Number.POSITIVE_INFINITY,
  [Reach.DIRECT]: -1,
  [Reach.GREAT_UNCLES]: 2,
  [Reach.SIBLINGS]: 1,
} satisfies Record<Reach, number>;

export function canopyScope(filters: ScopeFilters): CanopyScope {
  return { ...filters, memory: { isShownById: new Map(), siblingFamilies: new Map() } };
}

export function hasAllBranches({ branches }: CanopyScope): boolean {
  return branches.length === allBranchIds().length;
}

export function isLimbOpen(scope: CanopyScope, kind: LimbKind, id: string, level: number): boolean {
  const key = budKey(kind, id);
  const isOpen = chosenBuds().get(key);
  if (isOpen != null) {
    return isOpen;
  }
  return wasClosedEarlier(key) ? leadsToMatch(kind, id) : isLimbOpenAtFirst(scope, kind, id, level);
}

export function isWithoutFamily(scope: CanopyScope, id: string): boolean {
  return shownChildren(scope, id).length === 0 && shownPartners(scope, id).length === 0;
}

export function opensSiblingsAtFirst({ reach }: CanopyScope, level: number): boolean {
  return level <= lastSiblingLevels[reach];
}

export function shownChildren(scope: CanopyScope, id: string): ReadonlyArray<string> {
  return childIds(id).filter((child) => isShown(scope, child));
}

export function shownParents(scope: CanopyScope, id: string): ReadonlyArray<string> {
  return parentIds(id).filter((parent) => isShown(scope, parent));
}

export function shownPartners(scope: CanopyScope, id: string): ReadonlyArray<string> {
  return coupleIds(id).filter((partner) => isShown(scope, partner));
}

export function shownSiblings(scope: CanopyScope, id: string): ReadonlyArray<string> {
  const ofParents = shownParents(scope, id).flatMap((parent) => childIds(parent));
  const siblings = new Set([ofParents, siblingsWithoutParents(id)].flat());
  return [...siblings].filter((sibling) => sibling !== id && isShown(scope, sibling));
}

export function sideRelativeCount(scope: CanopyScope, id: string): number {
  const climbed = new Set([id]);
  let count = 0;
  for (const current of climbed) {
    count += siblingFamilyCount(scope, current);
    for (const parent of shownParents(scope, current)) {
      climbed.add(parent);
    }
  }
  return count;
}

function areChildrenOpenAtFirst({ rootId }: CanopyScope, id: string, level: number): boolean {
  return level < 0 || (level === 0 && id === rootId);
}

function isLimbOpenAtFirst(scope: CanopyScope, kind: LimbKind, id: string, level: number): boolean {
  const { reach } = scope;
  const isComplete = reach === Reach.COMPLETE;
  switch (kind) {
    case LimbKind.CHILDREN:
      return (
        isComplete ||
        areChildrenOpenAtFirst(scope, id, level) ||
        leadsToMatch(LimbKind.CHILDREN, id)
      );
    case LimbKind.PARENTS:
      return isComplete || level + 1 < openGenerationCount() || leadsToMatch(LimbKind.PARENTS, id);
    case LimbKind.SIBLINGS:
      return opensSiblingsAtFirst(scope, level) || leadsToMatch(LimbKind.SIBLINGS, id);
  }
}

function isShown(scope: CanopyScope, id: string): boolean {
  const { isShownById } = scope.memory;
  const known = isShownById.get(id) ?? isInScope(scope, id);
  isShownById.set(id, known);
  return known;
}

function isInScope(scope: CanopyScope, id: string): boolean {
  if (id === scope.rootId) {
    return true;
  }
  if (!isKeptByFilters(id)) {
    return false;
  }
  const ofPerson = branchesOf(id);
  return (
    hasAllBranches(scope) ||
    ofPerson == null ||
    ofPerson.some((branch) => scope.branches.includes(branch))
  );
}

function siblingFamilyCount(scope: CanopyScope, id: string): number {
  const { siblingFamilies } = scope.memory;
  const known =
    siblingFamilies.get(id) ??
    shownSiblings(scope, id).flatMap((sibling) => [[sibling], shownChildren(scope, sibling)].flat())
      .length;
  siblingFamilies.set(id, known);
  return known;
}

export type CanopyScope = RememberedScope & ScopeFilters;

type RememberedScope = { memory: ScopeMemory };

type ScopeFilters = { branches: ReadonlyArray<string>; reach: Reach; rootId: string };

type ScopeMemory = { isShownById: Map<string, boolean>; siblingFamilies: Map<string, number> };

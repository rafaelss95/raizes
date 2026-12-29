import type { CanopyScope } from '#source/client/tree/canopy-scope';
import { parentIds } from '#source/client/family/relatives';
import { openGenerationCount, isLinesView } from '#source/client/tree/canopy-measures';
import {
  hasAllBranches,
  isLimbOpen,
  opensSiblingsAtFirst,
  shownParents,
  shownSiblings,
} from '#source/client/tree/canopy-scope';
import { LimbKind } from '#source/client/tree/canopy-types';

export function ancestorHosts(scope: CanopyScope): AncestorHosts {
  const { rootId } = scope;
  const hosts = new Map<string, AncestorHost>();
  for (const childId of childrenBeforeParents(rootId)) {
    const childLevel = childId === rootId ? 0 : hosts.get(childId)?.level;
    if (childLevel == null) {
      continue;
    }
    const level = childLevel + 1;
    for (const parent of openParents(scope, childId, childLevel)) {
      if ((hosts.get(parent)?.level ?? 0) >= level) {
        continue;
      }
      hosts.set(parent, { childId, level });
    }
  }
  return hosts;
}

export function hasEmptyPlaces(scope: CanopyScope, level: number): boolean {
  return isLinesView() && hasAllBranches(scope) && level + 1 < openGenerationCount();
}

export function openParents(scope: CanopyScope, id: string, level: number): ReadonlyArray<string> {
  if (hasEmptyPlaces(scope, level)) {
    return parentIds(id);
  }
  return isLimbOpen(scope, LimbKind.PARENTS, id, level) ? shownParents(scope, id) : [];
}

export function siblingsBeside(scope: PlacedScope, id: string): ReadonlyArray<string> {
  return shownSiblings(scope, id).filter(
    (sibling) => !scope.hosts.has(sibling) && (siblingNeighbor(scope, sibling) ?? id) === id,
  );
}

function childrenBeforeParents(rootId: string): ReadonlyArray<string> {
  const visited = new Set<string>();
  const parentsFirst: string[] = [];
  const visit = (id: string): void => {
    if (visited.has(id)) {
      return;
    }
    visited.add(id);
    for (const parent of parentIds(id).toReversed()) {
      visit(parent);
    }
    parentsFirst.push(id);
  };
  visit(rootId);
  return parentsFirst.toReversed();
}

function siblingNeighbor(scope: PlacedScope, sibling: string): string | null {
  const { hosts, rootId } = scope;
  const parents = parentIds(sibling);
  const [host] = parents.flatMap((parent) => hosts.get(parent) ?? []);
  if (host == null) {
    return null;
  }
  const { childId, level } = host;
  if (opensSiblingsAtFirst(scope, level - 1)) {
    return childId;
  }
  const relatives = [rootId, ...hosts.keys()];
  const neighbor = relatives.find((id) => {
    const levelOfRelative = hosts.get(id)?.level ?? 0;
    return (
      opensSiblingsAtFirst(scope, levelOfRelative) &&
      openParents(scope, id, levelOfRelative).some((parent) => parents.includes(parent))
    );
  });
  return neighbor ?? childId;
}

type AncestorHost = { childId: string; level: number };

export type AncestorHosts = ReadonlyMap<string, AncestorHost>;

type HostedAncestors = { hosts: AncestorHosts };

export type PlacedScope = CanopyScope & HostedAncestors;

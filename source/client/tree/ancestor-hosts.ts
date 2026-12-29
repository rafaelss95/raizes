import type { CanopyScope } from '#source/client/tree/canopy-scope';
import { parentIds } from '#source/client/family/relatives';
import { openGenerationCount, isLinesView } from '#source/client/tree/canopy-measures';
import {
  hasAllBranches,
  isLimbOpen,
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

export function siblingsBeside(scope: PlacedScope, id: string): ReadonlyArray<string> {
  const { hosts } = scope;
  return shownSiblings(scope, id).filter((sibling) => {
    const [host] = parentIds(sibling).flatMap((parent) => hosts.get(parent) ?? []);
    return !hosts.has(sibling) && (host == null || host.childId === id);
  });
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

function openParents(scope: CanopyScope, id: string, level: number): ReadonlyArray<string> {
  if (hasEmptyPlaces(scope, level)) {
    return parentIds(id);
  }
  return isLimbOpen(scope, LimbKind.PARENTS, id, level) ? shownParents(scope, id) : [];
}

type AncestorHost = { childId: string; level: number };

export type AncestorHosts = ReadonlyMap<string, AncestorHost>;

type HostedAncestors = { hosts: AncestorHosts };

export type PlacedScope = CanopyScope & HostedAncestors;

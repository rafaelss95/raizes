import type { Branch, Family } from '#source/client/family/family-types';
import { family, findPerson } from '#source/client/family/family-store';
import { ancestorDepths, parentIds, siblingsWithoutParents } from '#source/client/family/relatives';

const branchesByFamily = new WeakMap<Family, ReadonlyMap<string, ReadonlyArray<string>>>();

export function allBranchIds(): ReadonlyArray<string> {
  return family().branches.map((branch) => branch.id);
}

export function branchesOf(id: string): ReadonlyArray<string> | null {
  const loaded = family();
  const known = branchesByFamily.get(loaded) ?? branchesByPerson(loaded.branches);
  branchesByFamily.set(loaded, known);
  return known.get(id) ?? null;
}

export function branchName(branchId: string): string {
  return family().branches.find((branch) => branch.id === branchId)?.name ?? '';
}

function branchesByPerson(
  branches: ReadonlyArray<Branch>,
): ReadonlyMap<string, ReadonlyArray<string>> {
  const result = new Map<string, string[]>();
  for (const { basePeople, id: branchId } of branches) {
    for (const personId of new Set(basePeople.flatMap((basePerson) => reachOf(basePerson)))) {
      const known = result.get(personId) ?? [];
      known.push(branchId);
      result.set(personId, known);
    }
  }
  return result;
}

function descendants(id: string): ReadonlyArray<string> {
  const reached = new Set([id]);
  for (const current of reached) {
    for (const child of findPerson(current)?.children ?? []) {
      reached.add(child);
    }
  }
  return [...reached];
}

function reachOf(basePerson: string): ReadonlyArray<string> {
  const ancestors = [...ancestorDepths(basePerson).keys()];
  const oldest = ancestors.flatMap((id) =>
    parentIds(id).length === 0 ? [id, ...siblingsWithoutParents(id)] : [],
  );
  return [oldest.flatMap((id) => descendants(id)), ancestors].flat();
}

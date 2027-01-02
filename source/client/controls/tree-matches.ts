import type { Family } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import {
  hasConfirmationFilter,
  isInConfirmation,
  openingConfirmations,
} from '#source/client/controls/confirmation-filter';
import { family } from '#source/client/family/family-store';
import { newPeople } from '#source/client/family/new-items';
import { hasTraits, TraitKind } from '#source/client/family/person-traits';
import {
  childIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';

let known: KnownMatches | null = null;

export function isKeptByFilters(id: string): boolean {
  return !isTreeFiltered() || keptPeople().has(id);
}

export function isMatch(id: string): boolean {
  return isInConfirmation(id) && hasTraits(id, viewState.traits);
}

export function isTreeFiltered(): boolean {
  return hasConfirmationFilter() || hasTraitFilter();
}

export function isTreeSearched(): boolean {
  return hasTraitFilter() || isConfirmationSearched();
}

export function treeFilterKey(): string {
  const { confirmations, rootId, traits } = viewState;
  const news = traits[TraitKind.NEWS] == null ? [] : newPeople.shown();
  return JSON.stringify([rootId, confirmations, traits, news]);
}

function closestPaths(rootId: string, matches: ReadonlySet<string>): ReadonlyMap<string, string> {
  const previous = new Map<string, string>([[rootId, rootId]]);
  let level = [rootId];
  while (level.length > 0) {
    const later: string[] = [];
    for (const id of level) {
      const unreached = relativesOf(id).filter((relative) => !previous.has(relative));
      const matching = unreached.filter((relative) => matches.has(relative));
      for (const relative of matching) {
        previous.set(relative, id);
      }
      level.push(...matching);
      later.push(...(matching.length < unreached.length ? [id] : []));
    }
    level = unreachedFrom(later, previous);
  }
  return previous;
}

function hasTraitFilter(): boolean {
  return Object.values(viewState.traits).some((choices) => choices != null);
}

function isConfirmationSearched(): boolean {
  return (
    hasConfirmationFilter() &&
    !openingConfirmations.every((level) => viewState.confirmations.includes(level))
  );
}

function keptPeople(): ReadonlySet<string> {
  const key = treeFilterKey();
  if (known?.family !== family() || known.key !== key) {
    known = { family: family(), ids: readKept(viewState.rootId), key };
  }
  return known.ids;
}

function readKept(rootId: string): ReadonlySet<string> {
  const matches = new Set(family().people.flatMap(({ id }) => (isMatch(id) ? [id] : [])));
  const previous = closestPaths(rootId, matches);
  const kept = new Set([rootId]);
  for (const match of matches) {
    let id = previous.has(match) ? match : rootId;
    while (!kept.has(id)) {
      kept.add(id);
      id = previous.get(id) ?? rootId;
    }
  }
  return kept;
}

function relativesOf(id: string): ReadonlyArray<string> {
  return [parentIds(id), childIds(id), partnerIds(id), siblingsWithoutParents(id)].flat();
}

function unreachedFrom(ids: ReadonlyArray<string>, previous: Map<string, string>): string[] {
  const reached: string[] = [];
  for (const id of ids) {
    for (const relative of relativesOf(id)) {
      if (previous.has(relative)) {
        continue;
      }
      previous.set(relative, id);
      reached.push(relative);
    }
  }
  return reached;
}

type KnownMatches = { family: Family; ids: ReadonlySet<string>; key: string };

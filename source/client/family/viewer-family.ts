import { currentStartPersonId, hasChosenStart } from '#source/client/app/start-person';
import { currentViewerId } from '#source/client/app/viewer';
import { ancestorDepths } from '#source/client/family/relatives';
import { least } from '#source/domain/extremes';

enum FamilyTie {
  ANCESTOR = 'ancestor',
  NONE = 'none',
  RELATIVE = 'relative',
}

const closestFirst = [FamilyTie.ANCESTOR, FamilyTie.RELATIVE, FamilyTie.NONE] as const;

export function closestToViewerFirst<T>(
  entries: ReadonlyArray<T>,
  peopleOf: (entry: T) => ReadonlyArray<string>,
): ReadonlyArray<T> {
  const ranked = entries.map((entry) => ({
    entry,
    rank: closestFirst.indexOf(viewerTie(peopleOf(entry))),
  }));
  return ranked.toSorted((one, other) => one.rank - other.rank).map(({ entry }) => entry);
}

export function nearestToPersonId(): string | null {
  return currentViewerId() ?? (hasChosenStart() ? currentStartPersonId() : null);
}

export function sharedAncestorCount(id: string): number {
  const viewerDepths = viewerAncestors();
  return [...ancestorDepths(id).keys()].filter((each) => viewerDepths.has(each)).length;
}

export function viewerDepth(ids: ReadonlyArray<string>): number | null {
  const depths = viewerAncestors();
  const found = ids.flatMap((id) => depths.get(id) ?? []);
  return found.length === 0 ? null : least(found);
}

function viewerAncestors(): ReadonlyMap<string, number> {
  const personId = nearestToPersonId();
  return personId == null ? new Map() : ancestorDepths(personId);
}

function viewerTie(ids: ReadonlyArray<string>): FamilyTie {
  if (viewerDepth(ids) != null) {
    return FamilyTie.ANCESTOR;
  }
  return ids.some((id) => sharedAncestorCount(id) > 0) ? FamilyTie.RELATIVE : FamilyTie.NONE;
}

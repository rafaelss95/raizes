import type { Origin } from '#source/client/family/family-types';
import type { PeopleByPlace } from '#source/client/scenes/journey/journey-types';
import { findPerson } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { ancestorDepths, parentIds } from '#source/client/family/relatives';
import {
  isSamePlaceOrState,
  kilometersBetween,
  placeOf,
} from '#source/client/scenes/journey/map-geometry';
import { SceneSide } from '#source/client/scenes/opening/night-colors';
import { parentSide } from '#source/client/scenes/opening/opening-placement';
import { MissingFamilyError } from '#source/errors/missing-family-error';

export function hasOrigin(id: string): boolean {
  return findPerson(id)?.origin != null;
}

export function isAlive(id: string): boolean {
  return findPerson(id)?.isDeceased !== true;
}

export function journeyLines(id: string): JourneyLines {
  const childOf = new Map<string, string>();
  const sides = new Map([[id, SceneSide.ROOT]]);
  const climb = (personId: string, side: SceneSide | null): void => {
    for (const parentId of parentIds(personId)) {
      if (childOf.has(parentId)) {
        continue;
      }
      const ownSide = side ?? parentSide(personId, parentId);
      childOf.set(parentId, personId);
      sides.set(parentId, ownSide);
      climb(parentId, ownSide);
    }
  };
  climb(id, null);
  const levels = ancestorDepths(id);
  const fatherSideIds = new Set(
    [...sides.keys()].filter((personId) => sides.get(personId) === SceneSide.FATHER),
  );
  const knownIds = [...levels.keys()].filter((personId) => hasOrigin(personId));
  const destinations = new Map<string, string>();
  for (const personId of knownIds) {
    const destination = nearestDescendant(childOf, personId);
    if (personId !== id && destination != null) {
      destinations.set(personId, destination);
    }
  }
  return { destinations, fatherSideIds, knownIds, levels, sides };
}

export function kilometersOfMove(fromId: string, toId: string): number {
  const from = originPlaceId(fromId);
  const to = originPlaceId(toId);
  return isSamePlaceOrState(from, to)
    ? 0
    : kilometersBetween(placeOf(from).position, placeOf(to).position);
}

export function levelOf({ levels }: JourneyLines, id: string): number {
  return levels.get(id) ?? 0;
}

export function originOf(id: string): Origin {
  const origin = findPerson(id)?.origin;
  if (origin == null) {
    throw new MissingFamilyError('The person has no known place');
  }
  return origin;
}

export function originPlaceId(id: string): string {
  return originOf(id).placeId;
}

export function originPlaceIds(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  return [...new Set(ids.map((id) => originPlaceId(id)))];
}

export function peopleByPlace(ids: ReadonlyArray<string>): PeopleByPlace {
  return groupedBy(ids, (id) => originPlaceId(id));
}

export function sortedByLine(
  lines: JourneyLines,
  ids: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const sideOrder = (id: string): number => Number(!lines.fatherSideIds.has(id));
  return ids.toSorted(
    (one, other) =>
      levelOf(lines, other) - levelOf(lines, one) || sideOrder(one) - sideOrder(other),
  );
}

function nearestDescendant(childOf: ReadonlyMap<string, string>, id: string): string | null {
  const childId = childOf.get(id);
  if (childId == null) {
    return null;
  }
  return hasOrigin(childId) ? childId : nearestDescendant(childOf, childId);
}

export type JourneyLines = {
  destinations: ReadonlyMap<string, string>;
  fatherSideIds: ReadonlySet<string>;
  knownIds: ReadonlyArray<string>;
  levels: ReadonlyMap<string, number>;
  sides: ReadonlyMap<string, SceneSide>;
};

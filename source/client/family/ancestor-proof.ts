import { findPerson, isGuest } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { isWeakLevel, LinkLevel } from '#source/client/family/link-level';
import { isUnproven, linkLevel, pathStartId, weakestOf } from '#source/client/family/path-level';
import { ancestorDepths, parentIds } from '#source/client/family/relatives';

const PARENT_COUNT = 2;
const sides = [FamilySide.FATHER, FamilySide.MOTHER] as const;

export function ancestorProof(): AncestorProof {
  const generations: GenerationProof[] = [];
  const seen = new Set<string>();
  const stops = new Map<string, LineStop>();
  let hasRepeatedPeople = false;
  let places = startPlaces();
  for (let distance = 1; places.length > 0; distance += 1) {
    for (const place of places) {
      hasRepeatedPeople ||= seen.has(place.id);
      seen.add(place.id);
      const stop = stopAt(place, distance - 1);
      if (stop != null && !stops.has(place.id)) {
        stops.set(place.id, stop);
      }
    }
    places = places.flatMap((place) => parentPlaces(place));
    if (places.length > 0 || distance === 1) {
      generations.push(generationOf(places, distance));
    }
  }
  return { generations, hasRepeatedPeople, stops: [...stops.values()] };
}

export function firstIncomplete(
  generations: ReadonlyArray<GenerationProof>,
  countOf: (generation: GenerationProof) => PlaceCounts,
): number {
  const index = generations.findIndex((generation) => {
    const { document, reserved, total } = countOf(generation);
    return document + reserved < total;
  });
  return (index === -1 ? generations.length : index) + 1;
}

export function shownProof(rootId: string): ReadonlyMap<number, PlaceCounts> {
  const generations = pathStartId() === rootId ? ancestorProof().generations : [];
  return new Map(
    generations.flatMap(({ all, distance }) =>
      all.reserved > 0 ? [] : [[distance, all] as const],
    ),
  );
}

function countPlaces(places: ReadonlyArray<Place>, total: number): PlaceCounts {
  const countOf = (level: LinkLevel | null): number =>
    places.filter((place) => shownLevel(place) === level).length;
  return {
    document: countOf(LinkLevel.DOCUMENT),
    family: countOf(LinkLevel.FAMILY),
    probable: countOf(LinkLevel.PROBABLE),
    reserved: countOf(null),
    total,
    unknown: total - places.length,
    veryProbable: countOf(LinkLevel.VERY_PROBABLE),
  };
}

function generationOf(places: ReadonlyArray<Place>, distance: number): GenerationProof {
  const total = PARENT_COUNT ** distance;
  const ofSide = (side: FamilySide): PlaceCounts =>
    countPlaces(
      places.filter((place) => place.side === side),
      total / PARENT_COUNT,
    );
  return {
    all: countPlaces(places, total),
    distance,
    father: ofSide(FamilySide.FATHER),
    mother: ofSide(FamilySide.MOTHER),
  };
}

function isHidden(id: string): boolean {
  return isGuest() && findPerson(id)?.isDeceased !== true;
}

function parentOf(id: string, side: FamilySide): string | null {
  const parentId = findPerson(id)?.[side];
  return parentIds(id).find((known) => known === parentId) ?? null;
}

function parentPlaces({ id, level, side }: Place): ReadonlyArray<Place> {
  return sides.flatMap((parentSide) => {
    const parentId = parentOf(id, parentSide);
    return parentId == null
      ? []
      : [
          {
            id: parentId,
            level: weakestOf([level, linkLevel({ childId: id, parentId })]),
            side: side ?? parentSide,
          },
        ];
  });
}

function shownLevel({ id, level }: Place): LinkLevel | null {
  return isHidden(id) ? null : level;
}

function startPlaces(): ReadonlyArray<Place> {
  return [{ id: pathStartId(), level: LinkLevel.DOCUMENT, side: null }];
}

function stopAt({ id, level, side }: Place, distance: number): LineStop | null {
  if (isWeakLevel(level) || isHidden(id)) {
    return null;
  }
  const unknownSides = sides.filter((parentSide) => parentOf(id, parentSide) == null);
  const unprovenIds = parentIds(id).filter((parentId) =>
    isWeakLevel(linkLevel({ childId: id, parentId })),
  );
  if (unknownSides.length === 0 && unprovenIds.length === 0) {
    return null;
  }
  const above = new Set(unprovenIds.flatMap((parentId) => [...ancestorDepths(parentId).keys()]));
  const dependentCount = [...above].filter((ancestorId) => isUnproven(ancestorId)).length;
  return { dependentCount, distance, personId: id, side, unknownSides, unprovenIds };
}

export type AncestorProof = {
  generations: ReadonlyArray<GenerationProof>;
  hasRepeatedPeople: boolean;
  stops: ReadonlyArray<LineStop>;
};

export type GenerationProof = {
  all: PlaceCounts;
  distance: number;
  father: PlaceCounts;
  mother: PlaceCounts;
};

export type LineStop = {
  dependentCount: number;
  distance: number;
  personId: string;
  side: FamilySide | null;
  unknownSides: ReadonlyArray<FamilySide>;
  unprovenIds: ReadonlyArray<string>;
};

type Place = { id: string; level: LinkLevel; side: FamilySide | null };

export type PlaceCounts = {
  document: number;
  family: number;
  probable: number;
  reserved: number;
  total: number;
  unknown: number;
  veryProbable: number;
};

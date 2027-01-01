import type { Person, PersonPlace } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { isWeakLevel, LinkLevel } from '#source/client/family/link-level';
import { normalizedText } from '#source/client/family/names';
import { firmestFirst, linkLevel } from '#source/client/family/path-level';
import { parentIds } from '#source/client/family/relatives';
import { stateNames } from '#source/client/texts/map-texts';
import { Country, originCopy } from '#source/client/texts/origin-texts';

export enum OriginClue {
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  CHILD = 'child',
  NONE = 'none',
  RESERVED = 'reserved',
}

const brazilNames = new Set<string>([Country.BRAZIL]);
export const PARENT_COUNT = 2;
const PLACE_DEPTH = 3;
const PLACE_SEPARATOR = ', ';
const SPACES_PATTERN = /[^\da-z]+/gu;
export const UNKNOWN_KEY = 'unknown';

export function ancestorOrigins(rootId: string): AncestorOrigins {
  const ends = lineEnds(rootId, weakestChosenLevel());
  const known = ends.filter(({ path }) => path.length > 0);
  const without = (isReserved: boolean): OriginPlace =>
    placeOf(
      ends.filter(
        ({ clue, path }) => path.length === 0 && (clue === OriginClue.RESERVED) === isReserved,
      ),
      [],
    );
  return { countries: placesIn(known, []), reserved: without(true), unknown: without(false) };
}

export function findOrigin(
  { countries, unknown }: AncestorOrigins,
  key: string,
): OriginPlace | null {
  if (key === UNKNOWN_KEY) {
    return unknown.share === 0 ? null : { ...unknown, key };
  }
  const pending = [...countries];
  for (const place of pending) {
    if (place.key === key) {
      return place;
    }
    pending.push(...place.places);
  }
  return null;
}

export function totalShare(parts: ReadonlyArray<Part>): number {
  let total = 0;
  for (const { share } of parts) {
    total += share;
  }
  return total;
}

export function weakestChosenLevel(): LinkLevel {
  return (
    firmestFirst.findLast((level) => viewState.confirmations.includes(level)) ?? LinkLevel.PROBABLE
  );
}

function birthOf(person: Person | null, canBeProbable: boolean): Birth | null {
  const places = (person?.places ?? []).filter(
    ({ isProbable = false }) => canBeProbable || !isProbable,
  );
  const births = sharedPath(places.filter((place) => isBirth(place)));
  if (births.length > 0) {
    return { clue: OriginClue.BIRTH, path: births };
  }
  const baptisms = sharedPath(places.filter(({ fact }) => fact === LifeFact.BAPTISM));
  return baptisms.length === 0 ? null : { clue: OriginClue.BAPTISM, path: baptisms };
}

function endOf({ childId, id, share }: Line, missing: number, canBeProbable: boolean): LineEnd {
  const end = { childId: null, path: [], personId: id, share: (share * missing) / PARENT_COUNT };
  const person = findPerson(id);
  if (isGuest() && person?.isDeceased !== true) {
    return { ...end, clue: OriginClue.RESERVED };
  }
  const own = childId == null ? null : birthOf(person, canBeProbable);
  if (own != null) {
    return { ...end, ...own };
  }
  const ofChild = birthOf(findPerson(childId), canBeProbable);
  return ofChild == null
    ? { ...end, clue: OriginClue.NONE }
    : { ...end, childId, clue: OriginClue.CHILD, path: ofChild.path };
}

function isBirth({ fact, label }: PersonPlace): boolean {
  return fact === LifeFact.BIRTH || (fact == null && originCopy.isOriginLabel(label));
}

function keyOf(path: PlacePath): string {
  return path
    .map((name) => normalizedText(name).replaceAll(SPACES_PATTERN, '-'))
    .join(VALUE_SEPARATOR);
}

function lineEnds(rootId: string, limit: LinkLevel): ReadonlyArray<LineEnd> {
  const canBeProbable = isWeakLevel(limit);
  const allowed = new Set(firmestFirst.slice(0, firmestFirst.indexOf(limit) + 1));
  const ends: LineEnd[] = [];
  const lines: Line[] = [{ childId: null, id: rootId, share: 1 }];
  for (const line of lines) {
    const { id, share } = line;
    const parents = parentIds(id).filter((parentId) =>
      allowed.has(linkLevel({ childId: id, parentId })),
    );
    for (const parentId of parents) {
      lines.push({ childId: id, id: parentId, share: share / PARENT_COUNT });
    }
    if (parents.length < PARENT_COUNT) {
      ends.push(endOf(line, PARENT_COUNT - parents.length, canBeProbable));
    }
  }
  return ends;
}

function pathIn({ place }: PersonPlace): PlacePath {
  const [country = '', region = null, ...others] = place.split(PLACE_SEPARATOR).toReversed();
  const state = brazilNames.has(country) ? originCopy.stateIn(region ?? '') : null;
  const regionName = state == null ? region : (stateNames.get(state) ?? state);
  return [country, regionName ?? [], others].flat().slice(0, PLACE_DEPTH);
}

function peopleOf(ends: ReadonlyArray<LineEnd>): ReadonlyArray<OriginPerson> {
  return [...groupedBy(ends, ({ personId }) => personId)]
    .flatMap(([id, lines]) => {
      const [first] = lines;
      return first == null
        ? []
        : [{ childId: first.childId, clue: first.clue, id, share: totalShare(lines) }];
    })
    .toSorted((one, other) => other.share - one.share || one.id.localeCompare(other.id));
}

function placeOf(ends: ReadonlyArray<LineEnd>, path: PlacePath): OriginPlace {
  const inside = ends.filter((end) => end.path.length > path.length);
  return {
    key: keyOf(path),
    name: path.at(-1) ?? '',
    path,
    people: peopleOf(ends.filter((end) => end.path.length === path.length)),
    places: placesIn(inside, path),
    share: totalShare(ends),
  };
}

function placesIn(ends: ReadonlyArray<LineEnd>, above: PlacePath): ReadonlyArray<OriginPlace> {
  return [...groupedBy(ends, ({ path }) => path[above.length] ?? '')]
    .map(([name, listed]) => placeOf(listed, [...above, name]))
    .toSorted((one, other) => other.share - one.share || one.name.localeCompare(other.name));
}

function sharedPath(places: ReadonlyArray<PersonPlace>): PlacePath {
  const paths = places
    .map((place) => pathIn(place))
    .toSorted((one, other) => other.length - one.length);
  const [longest = []] = paths;
  const split = longest.findIndex((name, index) =>
    paths.some((path) => index < path.length && path[index] !== name),
  );
  return split === -1 ? longest : longest.slice(0, split);
}

export type AncestorOrigins = {
  countries: ReadonlyArray<OriginPlace>;
  reserved: OriginPlace;
  unknown: OriginPlace;
};

type Birth = { clue: OriginClue; path: PlacePath };

type Line = { childId: string | null; id: string; share: number };

type LineEnd = Birth & LineOwner;

type LineOwner = { childId: string | null; personId: string; share: number };

export type OriginPerson = { childId: string | null; clue: OriginClue; id: string; share: number };

export type OriginPlace = {
  key: string;
  name: string;
  path: PlacePath;
  people: ReadonlyArray<OriginPerson>;
  places: ReadonlyArray<OriginPlace>;
  share: number;
};

type Part = { share: number };

type PlacePath = ReadonlyArray<string>;

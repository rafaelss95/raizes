import type { LifeEvent } from '#source/client/family/life-events';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import { placeName, placeRegion } from '#source/client/scenes/map/map-groups';
import { byName } from '#source/client/scenes/map/map-people';
import { mapCopy } from '#source/client/texts/map-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { least } from '#source/domain/extremes';

const PART_SEPARATOR = ' · ';

export function eventText({ date, fact, label, year }: LifeEvent): string {
  const isDated = date.length > 0 || fact == null;
  const yearText = year == null ? mapCopy.undated : String(year);
  return [label, isDated ? date : yearText].filter((part) => part.length > 0).join(', ');
}

export function isToldByFamily(personId: string, fact: LifeFact | null): boolean {
  const { birth = '', death = '' } = personOf(personId);
  switch (fact) {
    case LifeFact.BAPTISM:
      return false;
    case LifeFact.BIRTH:
      return panelCopy.isToldByFamily(birth);
    case LifeFact.BURIAL:
    case LifeFact.DEATH:
      return panelCopy.isToldByFamily(death);
    case LifeFact.LATER_MARRIAGE:
    case LifeFact.MARRIAGE:
    case null:
      return false;
  }
}

export function placesByPeople(places: ShownPlaces): ReadonlyArray<string> {
  const countAt = (placeId: string): number => places.get(placeId)?.visits.size ?? 0;
  return [...places.keys()].toSorted(
    (one, other) =>
      countAt(other) - countAt(one) || placeName(one).localeCompare(placeName(other), 'pt-BR'),
  );
}

export function placeSummary(placeId: string, places: ShownPlaces): string {
  const visits = places.get(placeId)?.visits ?? new Map<string, ReadonlyArray<LifeEvent>>();
  return summary([
    regionNote(placeId),
    mapCopy.people(visits.size),
    yearsText([...visits.values()].flat()),
  ]);
}

export function regionNote(placeId: string): string {
  const region = placeRegion(placeId);
  return region === placeOf(placeId).name ? '' : region;
}

export function summary(parts: ReadonlyArray<string>): string {
  return parts.filter((part) => part.length > 0).join(PART_SEPARATOR);
}

export function visitsByYear(placeId: string, places: ShownPlaces): ReadonlyArray<PlaceVisit> {
  return [...(places.get(placeId)?.visits ?? [])]
    .map(([personId, events]) => ({ events, personId, year: firstYear(events) }))
    .toSorted((one, other) => one.year - other.year || byName(one.personId, other.personId));
}

function firstYear(events: ReadonlyArray<LifeEvent>): number {
  return least(events.map(({ year }) => year ?? Number.MAX_SAFE_INTEGER));
}

function yearsText(events: ReadonlyArray<LifeEvent>): string {
  const range = { first: Number.POSITIVE_INFINITY, last: Number.NEGATIVE_INFINITY };
  for (const { year } of events) {
    range.first = Math.min(range.first, year ?? range.first);
    range.last = Math.max(range.last, year ?? range.last);
  }
  return Number.isFinite(range.first) ? mapCopy.years(range.first, range.last) : '';
}

type PlaceVisit = { events: ReadonlyArray<LifeEvent>; personId: string; year: number };

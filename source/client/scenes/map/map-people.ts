import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { LifeEvent } from '#source/client/family/life-events';
import type { TraitFilter } from '#source/client/family/person-traits';
import type { PlaceVisits, ShownPlaces, TravelLeg } from '#source/client/scenes/map/map-types';
import { viewState } from '#source/client/app/view-state';
import { isInConfirmation } from '#source/client/controls/confirmation-filter';
import { branchesOf } from '#source/client/family/branches';
import { familySide } from '#source/client/family/family-side';
import { family, isGuest, personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { birthPlaceCount, lifeEvents } from '#source/client/family/life-events';
import { centuryOf, hasTraits, TraitKind, UnknownTrait } from '#source/client/family/person-traits';
import { placeOf } from '#source/client/scenes/journey/map-geometry';

const collator = new Intl.Collator('pt-BR');

export function byName(one: string, other: string): number {
  return collator.compare(personOf(one).name, personOf(other).name);
}

export function peopleColor(personIds: Iterable<string>): string {
  return sideColor(sideOf(personIds));
}

function peopleInFilters(): ReadonlyArray<string> {
  const traits = withoutEra(viewState.traits);
  return family().people.flatMap(({ id }) => {
    const branches = branchesOf(id);
    const isShown =
      branches == null || branches.some((branch) => viewState.branches.includes(branch));
    return isShown && isInConfirmation(id) && hasTraits(id, traits) ? [id] : [];
  });
}

export function peopleWithoutDate(): ReadonlyArray<string> {
  return peopleInFilters()
    .filter((id) => lifeEvents(id).some(({ year }) => year == null && !isInEra(year)))
    .toSorted(byName);
}

export function peopleWithoutPlace(): ReadonlyArray<string> {
  return peopleInFilters()
    .filter((id) => lifeEvents(id).length === 0 && (!isGuest() || personOf(id).isDeceased === true))
    .toSorted(byName);
}

export function personPlaces(personId: string): ShownPlaces {
  return placesOf([personId], () => true);
}

export function shownLegs(): ReadonlyArray<TravelLeg> {
  return peopleInFilters().flatMap((id) => travelLegs(id).filter(({ year }) => isInEra(year)));
}

export function shownPlaces(): ShownPlaces {
  return placesOf(peopleInFilters(), ({ year }) => isInEra(year));
}

export function sideOf(personIds: Iterable<string>): FamilySide | null {
  const sides = new Set([...personIds].map((id) => familySide(id)));
  const [only = null] = sides;
  return sides.size === 1 ? only : null;
}

export function sideColor(side: FamilySide | null): string {
  switch (side) {
    case FamilySide.FATHER:
      return 'var(--father-side)';
    case FamilySide.MOTHER:
      return 'var(--mother-side)';
    case null:
      return 'var(--neutral)';
  }
}

export function travelLegs(personId: string): ReadonlyArray<TravelLeg> {
  const events = birthPlaceCount(personId) > 1 ? [] : lifeEvents(personId);
  return events.flatMap((arrival, index): ReadonlyArray<TravelLeg> => {
    const departure = events[index - 1];
    const isMove =
      departure != null &&
      departure.placeId !== arrival.placeId &&
      placeOf(departure.placeId).area == null &&
      placeOf(arrival.placeId).area == null;
    return isMove
      ? [
          {
            from: departure.placeId,
            isProbable: departure.isProbable || arrival.isProbable,
            personId,
            to: arrival.placeId,
            year: arrival.year,
          },
        ]
      : [];
  });
}

export function travelStops(personId: string): ReadonlyArray<TravelStop> {
  const stops: TravelStop[] = [];
  for (const event of lifeEvents(personId)) {
    const last = stops.at(-1);
    const isStaying = last?.placeId === event.placeId;
    const events = isStaying ? [last.events, event].flat() : [event];
    stops.splice(isStaying ? -1 : stops.length, 1, { events, placeId: event.placeId });
  }
  return stops;
}

function isInEra(year: number | null): boolean {
  const eras = viewState.traits[TraitKind.ERAS];
  return eras == null || eras.includes(year == null ? UnknownTrait.DATE : centuryOf(year));
}

function withoutEra(traits: TraitFilter): TraitFilter {
  return { ...traits, [TraitKind.ERAS]: null } satisfies Record<TraitKind, FilterChoices>;
}

function placesOf(
  personIds: ReadonlyArray<string>,
  isShown: (event: LifeEvent) => boolean,
): ShownPlaces {
  const places = new Map<string, Map<string, ReadonlyArray<LifeEvent>>>();
  for (const personId of personIds) {
    for (const event of lifeEvents(personId)) {
      if (!isShown(event)) {
        continue;
      }
      const visits = places.get(event.placeId) ?? new Map<string, ReadonlyArray<LifeEvent>>();
      visits.set(personId, [visits.get(personId) ?? [], event].flat());
      places.set(event.placeId, visits);
    }
  }
  return new Map(
    [...places].map(([placeId, visits]): readonly [string, PlaceVisits] => [
      placeId,
      { isProbable: [...visits.values()].flat().every(({ isProbable }) => isProbable), visits },
    ]),
  );
}

export type TravelStop = { events: ReadonlyArray<LifeEvent>; placeId: string };

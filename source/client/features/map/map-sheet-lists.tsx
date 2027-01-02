import type { ReactNode } from 'react';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import {
  MapHeading,
  MapNote,
  MapRow,
  MapTag,
  MapTagLook,
} from '#source/client/design-system/map-row';
import { lifeEvents } from '#source/client/family/life-events';
import { MapLifeEvents } from '#source/client/features/map/map-life-events';
import { MapPersonRow } from '#source/client/features/map/map-person-row';
import { placeName } from '#source/client/scenes/map/map-groups';
import {
  peopleColor,
  peopleWithoutDate,
  peopleWithoutPlace,
  travelStops,
} from '#source/client/scenes/map/map-people';
import { listStop } from '#source/client/scenes/map/map-sheets';
import {
  placesByPeople,
  placeSummary,
  regionNote,
  visitsByYear,
} from '#source/client/scenes/map/sheet-texts';
import { mapCopy } from '#source/client/texts/map-texts';

export function OffMapList(): ReactNode {
  const undated = peopleWithoutDate();
  const unknown = peopleWithoutPlace();
  const hasUndated = undated.length > 0;
  return (
    <>
      {hasUndated ? <MapHeading>{mapCopy.undatedHeading}</MapHeading> : null}
      {undated.map((id) => (
        <MapPersonRow
          events={lifeEvents(id).filter(({ year }) => year == null)}
          key={id}
          personId={id}
        />
      ))}
      {hasUndated ? <MapHeading>{mapCopy.unknownHeading}</MapHeading> : null}
      {unknown.length === 0 ? <MapNote>{mapCopy.emptyOffMap}</MapNote> : null}
      {unknown.map((id) => (
        <MapPersonRow events={[]} key={id} personId={id} />
      ))}
    </>
  );
}

export function PlaceList({ places }: PlacesProps): ReactNode {
  return placesByPeople(places).map((placeId) => (
    <MapRow
      color={peopleColor(places.get(placeId)?.visits.keys() ?? [])}
      detail={placeSummary(placeId, places)}
      key={placeId}
      name={
        <>
          {placeName(placeId)}
          {places.get(placeId)?.isProbable === true ? (
            <MapTag look={MapTagLook.DOUBT}>{mapCopy.probablePlace}</MapTag>
          ) : null}
        </>
      }
      onPress={() => listStop(placeId)}
    />
  ));
}

export function PlacePeople({ placeId, places }: PlacePeopleProps): ReactNode {
  const visits = visitsByYear(placeId, places);
  return visits.length === 0 ? (
    <MapNote>{mapCopy.emptyPlace}</MapNote>
  ) : (
    visits.map(({ events, personId }) => (
      <MapPersonRow events={events} key={personId} personId={personId} />
    ))
  );
}

export function RouteStops({ personId }: RouteStopsProps): ReactNode {
  const stops = travelStops(personId);
  return stops.length === 0 ? (
    <MapNote>{mapCopy.unknownPlace}</MapNote>
  ) : (
    stops.map(({ events, placeId }, index) => (
      <MapRow
        color={peopleColor([personId])}
        detail={regionNote(placeId)}
        key={`${String(index)} ${placeId}`}
        name={placeName(placeId)}
        number={index + 1}
        onPress={() => listStop(placeId)}
      >
        <MapLifeEvents events={events} personId={personId} />
      </MapRow>
    ))
  );
}

type PlacePeopleProps = { placeId: string; places: ShownPlaces };

type PlacesProps = { places: ShownPlaces };

type RouteStopsProps = { personId: string };

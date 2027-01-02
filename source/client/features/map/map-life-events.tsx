import type { ReactNode } from 'react';
import type { LifeEvent } from '#source/client/family/life-events';
import { MapMoment, MapNotice, MapTag, MapTagLook } from '#source/client/design-system/map-row';
import { eventText, isToldByFamily } from '#source/client/scenes/map/sheet-texts';
import { mapCopy } from '#source/client/texts/map-texts';

export function MapLifeEvents({ events, personId }: MapLifeEventsProps): ReactNode {
  return events.map((event, index) => (
    <MapMoment key={`${String(index)} ${eventText(event)}`} place={event.detail}>
      {eventText(event)}
      {event.isProbable ? <Doubt event={event} /> : null}
      {isToldByFamily(personId, event.fact) ? (
        <MapTag look={MapTagLook.PLAIN}>{mapCopy.familyTold}</MapTag>
      ) : null}
    </MapMoment>
  ));
}

function Doubt({ event }: DoubtProps): ReactNode {
  return event.fact == null ? (
    <MapNotice>{mapCopy.probablyHere}</MapNotice>
  ) : (
    <MapTag look={MapTagLook.DOUBT}>{mapCopy.probablePlace}</MapTag>
  );
}

type DoubtProps = { event: LifeEvent };

type MapLifeEventsProps = { events: ReadonlyArray<LifeEvent>; personId: string };

import type { ReactNode } from 'react';
import type { LifeEvent } from '#source/client/family/life-events';
import { viewState } from '#source/client/app/view-state';
import { MapRow } from '#source/client/design-system/map-row';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel } from '#source/client/family/kinship';
import { MapLifeEvents } from '#source/client/features/map/map-life-events';
import { peopleColor } from '#source/client/scenes/map/map-people';
import { listRoute } from '#source/client/scenes/map/map-sheets';

export function MapPersonRow({ events, personId }: MapPersonRowProps): ReactNode {
  return (
    <MapRow
      color={peopleColor([personId])}
      detail={kinshipLabel(viewState.rootId, personId)}
      name={personOf(personId).name}
      onPress={() => listRoute(personId)}
    >
      <MapLifeEvents events={events} personId={personId} />
    </MapRow>
  );
}

type MapPersonRowProps = { events: ReadonlyArray<LifeEvent>; personId: string };

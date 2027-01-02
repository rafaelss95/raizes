import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import { MapArea, MapShape, ShapeLook } from '#source/client/design-system/map-drawing';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import {
  areaOutline,
  worldOutline,
  WorldOutline,
} from '#source/client/scenes/journey/world-outlines';
import { peopleColor } from '#source/client/scenes/map/map-people';

const CLOSE_STATE_ZOOM = 40;
const FAINT_STATE_ZOOM = 7;

export function MapLands({ places, zoom }: MapLandsProps): ReactNode {
  const stateLook = zoom > CLOSE_STATE_ZOOM ? ShapeLook.STATE_CLOSE : ShapeLook.STATE;
  const areas = useMemo(
    () =>
      [...places].map(([placeId, { visits }]) => {
        const { area } = placeOf(placeId);
        return area == null ? null : (
          <MapArea color={peopleColor(visits.keys())} key={placeId} outline={areaOutline(area)} />
        );
      }),
    [places],
  );
  return (
    <>
      <MapShape look={ShapeLook.LAND} outline={worldOutline(WorldOutline.LAND)} />
      <MapShape look={ShapeLook.BORDER} outline={worldOutline(WorldOutline.BORDERS)} />
      <MapShape look={ShapeLook.HOME} outline={worldOutline(WorldOutline.BRAZIL)} />
      <MapShape look={ShapeLook.HOME} outline={worldOutline(WorldOutline.PORTUGAL)} />
      {areas}
      {zoom > FAINT_STATE_ZOOM ? (
        <MapShape look={stateLook} outline={worldOutline(WorldOutline.STATES)} />
      ) : null}
      <MapShape look={ShapeLook.LAND_EDGE} outline={worldOutline(WorldOutline.LAND)} />
      <MapShape look={ShapeLook.HOME_EDGE} outline={worldOutline(WorldOutline.BRAZIL)} />
      <MapShape look={ShapeLook.HOME_EDGE} outline={worldOutline(WorldOutline.PORTUGAL)} />
    </>
  );
}

type MapLandsProps = { places: ShownPlaces; zoom: number };

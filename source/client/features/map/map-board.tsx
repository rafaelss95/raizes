import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { ShownPlaces, TravelLeg } from '#source/client/scenes/map/map-types';
import { useStore } from '#source/client/app/use-store';
import { MapSurface } from '#source/client/design-system/map-controls';
import { MapDrawing, MapLand } from '#source/client/design-system/map-drawing';
import { MapPins } from '#source/client/design-system/map-pin';
import { MapLands } from '#source/client/features/map/map-lands';
import { MapMarks } from '#source/client/features/map/map-marks';
import { MapPlacePin } from '#source/client/features/map/map-place-pin';
import { useMapGestures } from '#source/client/features/map/use-map-gestures';
import { useMapStage } from '#source/client/features/map/use-map-stage';
import { mapPicture } from '#source/client/scenes/map/map-picture';
import { mapStage } from '#source/client/scenes/map/map-stage';

export function MapBoard({ legs, places }: MapBoardProps): ReactNode {
  const surface = useRef<HTMLDivElement>(null);
  useMapStage(surface, places);
  const { camera, routeProgress, size } = useStore(mapStage);
  const picture =
    camera == null || size.width === 0
      ? null
      : mapPicture({ camera, legs, places, routeProgress, size });
  const pins = picture?.pins ?? [];
  useMapGestures(surface, pins);
  return (
    <>
      <MapSurface reference={surface}>
        {picture == null ? null : (
          <MapDrawing height={size.height} width={size.width}>
            <MapLand x={picture.land.x} y={picture.land.y} zoom={picture.land.zoom}>
              <MapLands places={places} zoom={picture.land.zoom} />
            </MapLand>
            <MapMarks picture={picture} />
          </MapDrawing>
        )}
      </MapSurface>
      <MapPins>
        {pins.map((pin) => (
          <MapPlacePin key={pin.group.key} pin={pin} />
        ))}
      </MapPins>
    </>
  );
}

type MapBoardProps = { legs: ReadonlyArray<TravelLeg>; places: ShownPlaces };

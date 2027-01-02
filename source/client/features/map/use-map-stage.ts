import type { RefObject } from 'react';
import { useEffectEvent, useLayoutEffect } from 'react';
import type { ScreenSize } from '#source/client/scenes/camera/camera';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import { useElementSize } from '#source/client/design-system/use-element-size';
import { forgetMapContent } from '#source/client/scenes/map/map-content';
import { forgetSheets } from '#source/client/scenes/map/map-sheets';
import { forgetStage, keepPlacesVisible, measureStage } from '#source/client/scenes/map/map-stage';

export function useMapStage(surface: RefObject<HTMLElement | null>, places: ShownPlaces): void {
  const size = useElementSize(surface);
  const handleSize = useEffectEvent((next: ScreenSize) => measureStage(next, places));
  useLayoutEffect(
    () => (): void => {
      forgetMapContent();
      forgetStage();
      forgetSheets();
    },
    [],
  );
  useLayoutEffect(() => handleSize(size), [size]);
  useLayoutEffect(() => keepPlacesVisible(places), [places]);
}

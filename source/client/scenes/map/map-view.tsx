import { registerPageActions } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { MapSheetKind, viewState } from '#source/client/app/view-state';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { MapFilters } from '#source/client/features/map/map-filters';
import { MapScreen } from '#source/client/features/map/map-screen';
import { elementOf } from '#source/client/page/dom';
import { refreshMapContent } from '#source/client/scenes/map/map-content';
import { closeSheet, showSheet } from '#source/client/scenes/map/map-sheets';
import { applyReadingLayout } from '#source/client/views/reading-layout';
import { isMapView } from '#source/client/views/shown-view';

export function startMap(): void {
  const area = elementOf('map-area', HTMLElement);
  registerPageActions({ renderMap, showRoute });
  area.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && viewState.mapSheet != null) {
      closeSheet();
    }
  });
  showIn(
    elementOf('map-filters', HTMLElement),
    <MotionScope>
      <MapFilters />
    </MotionScope>,
  );
  showIn(
    area,
    <MotionScope>
      <MapScreen />
    </MotionScope>,
  );
}

function renderMap(): void {
  if (isMapView()) {
    applyReadingLayout();
    refreshMapContent();
  }
}

function showRoute(id: string): void {
  showSheet({ id, kind: MapSheetKind.ROUTE });
}

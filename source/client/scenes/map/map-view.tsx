import { registerPageActions } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { MapSheetKind, viewState } from '#source/client/app/view-state';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { MapScreen } from '#source/client/features/map/map-screen';
import { elementOf } from '#source/client/page/dom';
import { refreshMapContent } from '#source/client/scenes/map/map-content';
import { mapFilterPanel } from '#source/client/scenes/map/map-filters';
import { closeSheet, showSheet } from '#source/client/scenes/map/map-sheets';
import { applyReadingLayout } from '#source/client/views/reading-layout';
import { isMapView } from '#source/client/views/shown-view';

const panel = mapFilterPanel();

export function startMap(): void {
  const area = elementOf('map-area', HTMLElement);
  registerPageActions({ renderMap, showRoute });
  panel.draw();
  area.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && viewState.mapSheet != null) {
      closeSheet();
    }
  });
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
    panel.sync();
    refreshMapContent();
  }
}

function showRoute(id: string): void {
  showSheet({ id, kind: MapSheetKind.ROUTE });
}

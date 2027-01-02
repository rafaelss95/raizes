import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { MapContent } from '#source/client/scenes/map/map-content';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import { pageAction } from '#source/client/app/page-actions';
import { useViewState } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { MapSheetKind, ViewId } from '#source/client/app/view-state';
import { resetFilters } from '#source/client/controls/filter-changes';
import {
  MapEmpty,
  MapJumps,
  MapLists,
  MapPill,
  MapZoom,
  MapZoomButton,
  PillIcon,
} from '#source/client/design-system/map-controls';
import { MapSheetPlace } from '#source/client/design-system/map-sheet';
import { MapBoard } from '#source/client/features/map/map-board';
import { MapSheetScreen } from '#source/client/features/map/map-sheet-screen';
import { mapContent } from '#source/client/scenes/map/map-content';
import { mapRegions } from '#source/client/scenes/map/map-groups';
import { peopleWithoutDate, peopleWithoutPlace } from '#source/client/scenes/map/map-people';
import { closeSheet, showSheet } from '#source/client/scenes/map/map-sheets';
import { flyTo, zoomBy } from '#source/client/scenes/map/map-stage';
import { mapCopy } from '#source/client/texts/map-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const BUTTON_ZOOM = 1.8;
const REGION_ZOOM = 300;

export function MapScreen(): ReactNode {
  const isShown = useViewState(({ view }) => view === ViewId.MAP);
  const content = useStore(mapContent);
  return isShown && content != null ? <ShownMap shown={content} /> : null;
}

function Jumps({ places }: PlacesProps): ReactNode {
  const regions = useMemo(() => mapRegions(places), [places]);
  return (
    <MapJumps label={pageCopy.mapJumps}>
      <MapPill onPress={() => goTo([...places.keys()])}>{mapCopy.everything}</MapPill>
      {regions.map(({ name, placeIds }) => (
        <MapPill key={placeIds.join(',')} onPress={() => goTo(placeIds, REGION_ZOOM)}>
          {name}
        </MapPill>
      ))}
    </MapJumps>
  );
}

function goTo(placeIds: ReadonlyArray<string>, zoom?: number): void {
  closeSheet();
  flyTo(placeIds, zoom);
}

function Lists({ places }: PlacesProps): ReactNode {
  const offMapCount = new Set([peopleWithoutPlace(), peopleWithoutDate()].flat()).size;
  return (
    <MapLists>
      <MapPill onPress={() => showSheet({ id: '', kind: MapSheetKind.PLACES })}>
        {mapCopy.placesCount(places.size)}
      </MapPill>
      <MapPill onPress={() => showSheet({ id: '', kind: MapSheetKind.OFF_MAP })}>
        {mapCopy.offMapCount(offMapCount)}
      </MapPill>
      <MapPill icon={PillIcon.PLAY} onPress={() => pageAction('openJourney')()}>
        {pageCopy.mapJourney}
      </MapPill>
    </MapLists>
  );
}

function ShownMap({ shown }: ShownMapProps): ReactNode {
  const { legs, places } = shown;
  const sheet = useViewState(({ mapSheet }) => mapSheet);
  return (
    <>
      <MapBoard legs={legs} places={places} />
      <Jumps places={places} />
      <Lists places={places} />
      <MapZoom>
        <MapZoomButton
          label={pageShellTexts.zoomIn}
          onPress={() => zoomBy(BUTTON_ZOOM)}
          sign={pageShellTexts.plusSign}
        />
        <MapZoomButton
          label={pageShellTexts.zoomOut}
          onPress={() => zoomBy(1 / BUTTON_ZOOM)}
          sign={pageShellTexts.minusSign}
        />
      </MapZoom>
      {places.size === 0 ? (
        <MapEmpty action={pageCopy.mapClear} onPress={resetFilters} text={pageCopy.mapEmpty} />
      ) : null}
      <MapSheetPlace>
        {sheet == null ? null : <MapSheetScreen key="sheet" places={places} sheet={sheet} />}
      </MapSheetPlace>
    </>
  );
}

type PlacesProps = { places: ShownPlaces };

type ShownMapProps = { shown: MapContent };

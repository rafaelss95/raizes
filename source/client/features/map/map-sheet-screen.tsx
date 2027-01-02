import type { ReactNode } from 'react';
import type { MapSheet as ChosenSheet } from '#source/client/app/view-state';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { MapSheetKind, viewState } from '#source/client/app/view-state';
import { MapSheet } from '#source/client/design-system/map-sheet';
import { branchesOf, branchName } from '#source/client/family/branches';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel } from '#source/client/family/kinship';
import {
  OffMapList,
  PlaceList,
  PlacePeople,
  RouteStops,
} from '#source/client/features/map/map-sheet-lists';
import { placeName } from '#source/client/scenes/map/map-groups';
import { peopleWithoutPlace } from '#source/client/scenes/map/map-people';
import { closeSheet, sheetTrail, showEarlierSheet } from '#source/client/scenes/map/map-sheets';
import { placeSummary, summary } from '#source/client/scenes/map/sheet-texts';
import { mapCopy } from '#source/client/texts/map-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function MapSheetScreen({ places, sheet }: MapSheetScreenProps): ReactNode {
  const { earlier, openCount } = useStore(sheetTrail);
  const { content, detail, title } = contentOf(sheet, places);
  const isRoute = sheet.kind === MapSheetKind.ROUTE;
  return (
    <MapSheet
      back={earlier.length === 0 ? null : { label: pageCopy.mapBack, onPress: showEarlierSheet }}
      close={{ label: pageCopy.close, onPress: closeSheet }}
      detail={detail}
      extra={
        isRoute
          ? { label: pageCopy.mapSeePerson, onPress: () => pageAction('selectPerson')(sheet.id) }
          : null
      }
      focusCount={openCount}
      title={title}
    >
      {content}
    </MapSheet>
  );
}

function contentOf({ id, kind }: ChosenSheet, places: ShownPlaces): SheetContent {
  switch (kind) {
    case MapSheetKind.OFF_MAP:
      return {
        content: <OffMapList />,
        detail: mapCopy.withoutKnownPlace(mapCopy.people(peopleWithoutPlace().length)),
        title: mapCopy.offMap,
      };
    case MapSheetKind.PLACE:
      return {
        content: <PlacePeople placeId={id} places={places} />,
        detail: placeSummary(id, places),
        title: placeName(id),
      };
    case MapSheetKind.PLACES:
      return {
        content: <PlaceList places={places} />,
        detail: mapCopy.withFilters(mapCopy.placesCount(places.size)),
        title: mapCopy.places,
      };
    case MapSheetKind.ROUTE:
      return {
        content: <RouteStops personId={id} />,
        detail: summary([kinshipLabel(viewState.rootId, id), branchNames(id)]),
        title: personOf(id).name,
      };
  }
}

function branchNames(personId: string): string {
  return mapCopy.joined((branchesOf(personId) ?? []).map((branch) => branchName(branch)));
}

type MapSheetScreenProps = { places: ShownPlaces; sheet: ChosenSheet };

type SheetContent = { content: ReactNode; detail: string; title: string };

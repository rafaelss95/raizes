import { MapSheetKind, viewState } from '#source/client/app/view-state';

export function chosenPersonId(): string | null {
  switch (viewState.mapSheet?.kind) {
    case MapSheetKind.OFF_MAP:
    case MapSheetKind.PLACE:
    case MapSheetKind.PLACES:
      return null;
    case MapSheetKind.ROUTE:
      return viewState.mapSheet.id;
    case undefined:
      return null;
  }
}

export function chosenPlaceId(): string | null {
  switch (viewState.mapSheet?.kind) {
    case MapSheetKind.OFF_MAP:
      return null;
    case MapSheetKind.PLACE:
      return viewState.mapSheet.id;
    case MapSheetKind.PLACES:
    case MapSheetKind.ROUTE:
    case undefined:
      return null;
  }
}

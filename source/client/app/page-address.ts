import type { OpenWindows } from '#source/client/app/open-windows';
import type { MapSheet } from '#source/client/app/view-state';
import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { LinkLevel } from '#source/client/family/link-level';
import type { TraitFilter } from '#source/client/family/person-traits';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { openWindows } from '#source/client/app/open-windows';
import { currentStartPersonId } from '#source/client/app/start-person';
import { MapSheetKind, Reach, viewState, ViewId } from '#source/client/app/view-state';
import { windowsIn } from '#source/client/app/window-address';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import {
  confirmationsIn,
  isOpeningConfirmation,
} from '#source/client/controls/confirmation-filter';
import { choicesIn } from '#source/client/controls/filter-choices';
import { allBranchIds } from '#source/client/family/branches';
import { family, isGuest, isKnownPerson } from '#source/client/family/family-store';
import { traitCounts, TraitKind } from '#source/client/family/person-traits';
import { isFocusView, isTree3DView } from '#source/client/views/shown-view';

enum AddressKey {
  BRANCHES = 'branches',
  CONFIRMATION = 'confirmation',
  DETAILS = 'details',
  PERSON = 'person',
  REACH = 'reach',
  START = 'start',
  VIEW = 'view',
}

const DEFAULT_REACH = Reach.DIRECT;
const TREE_3D_KEY = 'tree-3d';

export function addressOf(state: AddressState): string {
  const { branches, confirmations, hasDetails } = state;
  const { mapSheet, personId, reach, rootId, traits, view, windows } = state;
  const isMap = view === ViewId.MAP;
  const isEveryBranch = branches.length === allBranchIds().length;
  const sheetEntries = isMap && mapSheet != null ? [[mapSheet.kind, mapSheet.id] as const] : [];
  const chosenTraits = Object.values(TraitKind).map(
    (kind) => [kind, traits[kind]?.join(VALUE_SEPARATOR) ?? null] as const,
  );
  const entries = [
    [AddressKey.VIEW, view],
    [AddressKey.PERSON, personId],
    [AddressKey.DETAILS, hasDetails ? '' : null],
    [AddressKey.START, isUsualStart(rootId) ? null : rootId],
    [AddressKey.REACH, reach === DEFAULT_REACH ? null : reach],
    [AddressKey.BRANCHES, isEveryBranch ? null : branches.join(VALUE_SEPARATOR)],
    [AddressKey.CONFIRMATION, confirmationValue(confirmations)],
  ] as const;
  const parameters = [entries, chosenTraits, sheetEntries, [...windows]]
    .flat()
    .flatMap(([key, value]) =>
      value == null ? [] : [value.length === 0 ? key : `${key}=${encodedValue(value)}`],
    );
  return `?${parameters.join('&')}`;
}

export function addressState(search: string): AddressState {
  const parameters = new URLSearchParams(search);
  const rootId = parameters.get(AddressKey.START);
  const personId = parameters.get(AddressKey.PERSON) ?? parameters.get(TREE_3D_KEY);
  const reach = parameters.get(AddressKey.REACH);
  const view = viewIn(parameters);
  const isMap = view === ViewId.MAP;
  return {
    branches: branchesIn(parameters.get(AddressKey.BRANCHES)),
    confirmations: confirmationsIn(parameters.get(AddressKey.CONFIRMATION)),
    hasDetails: parameters.has(AddressKey.DETAILS),
    mapSheet: isMap ? mapSheetIn(parameters) : null,
    personId: isKnownPerson(personId) ? personId : null,
    reach: Object.values(Reach).find((option) => option === reach) ?? DEFAULT_REACH,
    rootId: isKnownPerson(rootId) ? rootId : currentStartPersonId(),
    traits: traitsIn(parameters),
    view,
    windows: windowsIn(parameters),
  };
}

function hasFocusDetails(): boolean {
  return isFocusView() && viewState.selectedId != null;
}

export function hasPersonInAddress(search: string): boolean {
  return new URLSearchParams(search).has(AddressKey.PERSON);
}

export function personAddress(id: string): string {
  const address = new URL(location.pathname, location.origin);
  address.searchParams.set(AddressKey.PERSON, id);
  return address.href;
}

export function viewInAddress(search: string): ViewId {
  return viewIn(new URLSearchParams(search));
}

export function shownAddress(windows: OpenWindows = openWindows()): string {
  const personId = shownPersonId();
  return addressOf({ ...viewState, hasDetails: hasFocusDetails(), personId, windows });
}

export function shownPersonId(): string | null {
  const { focusedId, rootId, selectedId } = viewState;
  const isFocusElsewhere = isFocusView() && (isTree3DView() || focusedId !== rootId);
  return selectedId ?? (isFocusElsewhere ? focusedId : null);
}

function branchesIn(text: string | null): ReadonlyArray<string> {
  const known = allBranchIds();
  const chosen = text == null ? [] : text.split(VALUE_SEPARATOR);
  const branches = known.filter((id) => chosen.includes(id));
  return branches.length === 0 ? known : branches;
}

function confirmationValue(levels: ReadonlyArray<LinkLevel>): string | null {
  const isUsual = levels.length === 0 || isOpeningConfirmation(levels);
  return isUsual ? null : levels.join(VALUE_SEPARATOR);
}

function encodedValue(value: string): string {
  return value
    .split(VALUE_SEPARATOR)
    .map((part) => encodeURIComponent(part))
    .join(VALUE_SEPARATOR);
}

function isUsualStart(rootId: string): boolean {
  return rootId === family().startPersonId && rootId === currentStartPersonId();
}

function isMapSheet({ id, kind }: MapSheet): boolean {
  switch (kind) {
    case MapSheetKind.OFF_MAP:
      return id.length === 0;
    case MapSheetKind.PLACE:
      return Object.hasOwn(family().places, id);
    case MapSheetKind.PLACES:
      return id.length === 0;
    case MapSheetKind.ROUTE:
      return isKnownPerson(id);
  }
}

function mapSheetIn(parameters: URLSearchParams): MapSheet | null {
  const sheets = Object.values(MapSheetKind).flatMap((kind) => {
    const id = parameters.get(kind);
    return id == null ? [] : [{ id, kind }];
  });
  return sheets.find((sheet) => isMapSheet(sheet)) ?? null;
}

function traitsIn(parameters: URLSearchParams): TraitFilter {
  const choicesOf = (kind: TraitKind): FilterChoices => {
    const chosen = parameters.get(kind)?.split(VALUE_SEPARATOR) ?? [];
    return chosen.length === 0 ? null : choicesIn(chosen, [...traitCounts(kind).keys()]);
  };
  return {
    [TraitKind.DOCUMENTS]: choicesOf(TraitKind.DOCUMENTS),
    [TraitKind.ERAS]: choicesOf(TraitKind.ERAS),
    [TraitKind.LIVES]: choicesOf(TraitKind.LIVES),
    [TraitKind.NEWS]: isGuest() ? null : choicesOf(TraitKind.NEWS),
    [TraitKind.PLACES]: choicesOf(TraitKind.PLACES),
    [TraitKind.SURNAMES]: choicesOf(TraitKind.SURNAMES),
  };
}

function viewIn(parameters: URLSearchParams): ViewId {
  if (parameters.has(TREE_3D_KEY)) {
    return ViewId.TREE_3D;
  }
  const text = parameters.get(AddressKey.VIEW);
  const views = Object.values(ViewId);
  return (
    views.find((view) => view === text) ??
    views.find((view) => view === storedText(StorageKey.VIEW)) ??
    ViewId.CANOPY
  );
}

export type AddressState = {
  branches: ReadonlyArray<string>;
  confirmations: ReadonlyArray<LinkLevel>;
  hasDetails: boolean;
  mapSheet: MapSheet | null;
  personId: string | null;
  reach: Reach;
  rootId: string;
  traits: TraitFilter;
  view: ViewId;
  windows: OpenWindows;
};

import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { currentStartPersonId } from '#source/client/app/start-person';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { allBranchIds } from '#source/client/family/branches';
import { family, isKnownPerson } from '#source/client/family/family-store';

enum AddressKey {
  BRANCHES = 'branches',
  DETAILS = 'details',
  LEGEND = 'legend',
  PERSON = 'person',
  REACH = 'reach',
  START = 'start',
  VIEW = 'view',
}

const BRANCH_SEPARATOR = ',';
const DEFAULT_REACH = Reach.DIRECT;
const OPEN_DETAILS = 'open';
const legendFilters = new Set(['deceased', 'family', 'green', 'indexed']);

export function addressOf(state: AddressState): string {
  const { branches, hasDetails, legendFilter, personId, reach, rootId, view } = state;
  const isEveryBranch = branches.length === allBranchIds().length;
  const entries = [
    [AddressKey.VIEW, view],
    [AddressKey.PERSON, personId],
    [AddressKey.DETAILS, hasDetails ? OPEN_DETAILS : null],
    [AddressKey.START, isUsualStart(rootId) ? null : rootId],
    [AddressKey.REACH, reach === DEFAULT_REACH ? null : reach],
    [AddressKey.BRANCHES, isEveryBranch ? null : branches.join(BRANCH_SEPARATOR)],
    [AddressKey.LEGEND, legendFilter],
  ] as const;
  const parameters = entries.flatMap(([key, value]) =>
    value == null
      ? []
      : [
          `${key}=${value
            .split(BRANCH_SEPARATOR)
            .map((part) => encodeURIComponent(part))
            .join(BRANCH_SEPARATOR)}`,
        ],
  );
  return `?${parameters.join('&')}`;
}

export function addressState(search: string): AddressState {
  const parameters = new URLSearchParams(search);
  const rootId = parameters.get(AddressKey.START);
  const personId = parameters.get(AddressKey.PERSON);
  const legend = parameters.get(AddressKey.LEGEND);
  const reach = parameters.get(AddressKey.REACH);
  return {
    branches: branchesIn(parameters.get(AddressKey.BRANCHES)),
    hasDetails: parameters.get(AddressKey.DETAILS) === OPEN_DETAILS,
    legendFilter: legend != null && legendFilters.has(legend) ? legend : null,
    personId: isKnownPerson(personId) ? personId : null,
    reach: Object.values(Reach).find((option) => option === reach) ?? DEFAULT_REACH,
    rootId: isKnownPerson(rootId) ? rootId : currentStartPersonId(),
    view: viewIn(parameters.get(AddressKey.VIEW)),
  };
}

export function hasFamilyDetails(): boolean {
  return viewState.view === ViewId.FAMILY && viewState.selectedId != null;
}

export function personAddress(id: string): string {
  const address = new URL(location.pathname, location.origin);
  address.searchParams.set(AddressKey.PERSON, id);
  return address.href;
}

export function shownPersonId(): string | null {
  const { focusedId, rootId, selectedId, view } = viewState;
  const isFocusElsewhere = view === ViewId.FAMILY && focusedId !== rootId;
  return selectedId ?? (isFocusElsewhere ? focusedId : null);
}

function branchesIn(text: string | null): ReadonlyArray<string> {
  const known = allBranchIds();
  const chosen = text == null ? [] : text.split(BRANCH_SEPARATOR);
  const branches = known.filter((id) => chosen.includes(id));
  return branches.length === 0 ? known : branches;
}

function isUsualStart(rootId: string): boolean {
  return rootId === family().startPersonId && rootId === currentStartPersonId();
}

function viewIn(text: string | null): ViewId {
  const views = Object.values(ViewId);
  return (
    views.find((view) => view === text) ??
    views.find((view) => view === storedText(StorageKey.VIEW)) ??
    ViewId.CANOPY
  );
}

export type AddressState = {
  branches: ReadonlyArray<string>;
  hasDetails: boolean;
  legendFilter: string | null;
  personId: string | null;
  reach: Reach;
  rootId: string;
  view: ViewId;
};

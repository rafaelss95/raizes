import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isDrawerOpen } from '#source/client/controls/drawer-space';
import { isOutsideFilters } from '#source/client/controls/person-filters';
import { newPeople } from '#source/client/family/new-items';
import { TraitKind } from '#source/client/family/person-traits';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { changeMarks } from '#source/client/tree/canopy-world';

const state: NewcomersState = { ids: new Set(), onMeet: null };

export function listenToMeetings(onMeet: MeetPerson): void {
  state.onMeet = onMeet;
}

export function meetPerson(id: string): void {
  if (state.ids.has(id)) {
    setNewcomers(new Set([...state.ids].filter((other) => other !== id)));
    state.onMeet?.(id);
  }
}

export function setNewcomers(ids: ReadonlySet<string>): void {
  const isSame = ids.size === state.ids.size && [...ids].every((id) => state.ids.has(id));
  if (!isSame) {
    state.ids = ids;
    showNewcomers();
    filterNewcomers(ids);
  }
}

export function showNewcomers(): void {
  changeMarks({ newBudKeys: budsToNewcomers(), newcomerIds: state.ids });
}

function budsToNewcomers(): ReadonlySet<string> {
  const { buds = [], positions } = currentCanopy() ?? {};
  const closed = buds
    .filter(({ isOpen }) => !isOpen)
    .toSorted((one, other) => one.reach.size - other.reach.size);
  const hidden = [...state.ids].filter(
    (id) => positions?.has(id) !== true && !isOutsideFilters(id),
  );
  return new Set(hidden.flatMap((id) => closed.find(({ reach }) => reach.has(id))?.key ?? []));
}

function filterNewcomers(ids: ReadonlySet<string>): void {
  const hasMore = newPeople.keep(ids);
  if (!hasMore) {
    return;
  }
  if (isDrawerOpen()) {
    pageAction('drawTraitFields')();
  }
  if (viewState.traits[TraitKind.NEWS] != null) {
    pageAction('render')(true);
  }
}

type MeetPerson = (id: string) => void;

type NewcomersState = { ids: ReadonlySet<string>; onMeet: MeetPerson | null };

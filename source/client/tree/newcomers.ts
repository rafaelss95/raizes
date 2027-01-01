import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isDrawerOpen } from '#source/client/controls/drawer-space';
import { isOutsideFilters } from '#source/client/controls/person-filters';
import { keepNewPeople } from '#source/client/family/new-people';
import { TraitKind } from '#source/client/family/person-traits';
import { worldElement } from '#source/client/page/areas';
import { newcomerTexts } from '#source/client/texts/newcomer-texts';
import { currentCanopy } from '#source/client/tree/canopy-store';

const DESCRIPTION = 'aria-description';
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
  const world = worldElement();
  for (const mark of world.querySelectorAll('.newcomer-badge, .newcomer-dot')) {
    mark.parentElement?.removeAttribute(DESCRIPTION);
    mark.remove();
  }
  if (state.ids.size === 0) {
    return;
  }
  const cards = [...world.querySelectorAll<HTMLElement>('.card')];
  for (const card of cards.filter(({ dataset }) => state.ids.has(dataset.id ?? ''))) {
    card.append(newcomerMark('newcomer-badge', newcomerTexts.badge));
    card.setAttribute(DESCRIPTION, newcomerTexts.spoken);
  }
  const keys = budsToNewcomers();
  const buds = [...world.querySelectorAll<HTMLElement>('.bud')];
  for (const bud of buds.filter(({ dataset }) => keys.has(dataset.bud ?? ''))) {
    bud.append(newcomerMark('newcomer-dot', ''));
    bud.setAttribute(DESCRIPTION, newcomerTexts.spokenLimb);
  }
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
  const hasMore = keepNewPeople(ids);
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

function newcomerMark(name: string, text: string): HTMLElement {
  const mark = document.createElement('span');
  mark.className = name;
  mark.dataset.part = name;
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = text;
  return mark;
}

type MeetPerson = (id: string) => void;

type NewcomersState = { ids: ReadonlySet<string>; onMeet: MeetPerson | null };

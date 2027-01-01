import type { ViewState } from '#source/client/app/view-state';
import type { ChosenBuds } from '#source/client/tree/canopy-store';
import { pageAction } from '#source/client/app/page-actions';
import { storeStartPerson } from '#source/client/app/start-person';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { confirmationsWith } from '#source/client/controls/confirmation-filter';
import { isOutsideBranches, isOutsideFilters } from '#source/client/controls/person-filters';
import { isKeptByFilters, isMatch } from '#source/client/controls/tree-matches';
import { allBranchIds } from '#source/client/family/branches';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { anyTrait } from '#source/client/family/person-traits';
import { isCanopyView, isReadingView, readingPane } from '#source/client/page/areas';
import { selectPerson } from '#source/client/panel/person-panel';
import { reachTexts } from '#source/client/texts/controls-texts';
import { growTo, isPersonInCanopy } from '#source/client/tree/canopy';
import { keptBuds, restoreBuds } from '#source/client/tree/canopy-store';
import { currentLayout } from '#source/client/tree/layout-store';
import { showSelectedPerson } from '#source/client/tree/viewport';
import { captureFaces } from '#source/client/views/faces';
import { focusFamily } from '#source/client/views/family-view';
import { isTree3DView } from '#source/client/views/shown-view';
import { enterView } from '#source/client/views/view-motion';

export function openPerson(id: string): void {
  if (!isKnownPerson(id)) {
    return;
  }
  switch (viewState.view) {
    case ViewId.CANOPY:
      openInCanopy(id);
      break;
    case ViewId.FAMILY:
      focusFamily(id);
      break;
    case ViewId.FAN:
      openInFan(id);
      break;
    case ViewId.GENERATIONS:
      openInGenerations(id);
      break;
    case ViewId.LINES:
      openInCanopy(id);
      break;
    case ViewId.MAP:
      openInMap(id);
      break;
    case ViewId.TREE_3D:
      openInTree3D(id);
      break;
  }
}

export function setRootPerson(id: string): void {
  const faces = captureFaces();
  storeStartPerson(id);
  if (isReadingView() || isTree3DView()) {
    viewState.focusedId = null;
  }
  pageAction('syncControls')();
  pageAction('render')(true);
  pageAction('renderPanel')();
  enterView(faces);
}

function isListed(id: string): boolean {
  return isReadingView() ? isMatch(id) : isKeptByFilters(id);
}

function isShown(id: string): boolean {
  if (isCanopyView()) {
    return isPersonInCanopy(id);
  }
  return isReadingView() || currentLayout()?.positions.has(id) === true;
}

function openInCanopy(id: string): void {
  const buds = keptBuds();
  if (!isPersonInCanopy(id) && growTo(id)) {
    viewState.selectedId = id;
    pageAction('render')(false);
    showSelection();
    return;
  }
  const before = { ...viewState };
  const isWider = !isPersonInCanopy(id);
  if (isWider) {
    widenTo(id);
  }
  if (!isPersonInCanopy(id)) {
    restoreBuds(buds);
    openWithoutCard(id, before);
    return;
  }
  viewState.selectedId = id;
  if (isWider) {
    redrawControls(false);
  }
  showSelection();
  if (isWider) {
    offerReturn(id, before, buds);
  }
}

function openInFan(id: string): void {
  if (isOutsideFilters(id)) {
    showWithFilters(id);
  }
  viewState.selectedId = id;
  if (isShown(id)) {
    showSelection();
    return;
  }
  pageAction('renderPanel')();
  pageAction('updateHighlight')();
}

function openInGenerations(id: string): void {
  if (isOutsideBranches(id) || !isMatch(id)) {
    showWithFilters(id);
  } else {
    pageAction('render')(false);
  }
  selectPerson(id);
  readingPane()
    .querySelector(`[data-person-row="${CSS.escape(id)}"]`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openInMap(id: string): void {
  if (isOutsideFilters(id)) {
    showWithFilters(id);
  }
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
  pageAction('showRoute')(id);
}

function openInTree3D(id: string): void {
  if (isOutsideFilters(id)) {
    showWithFilters(id);
  }
  pageAction('showInTree3D')(id);
}

function offerReturn(id: string, before: ViewBefore, buds: ChosenBuds): void {
  const { rootId } = viewState;
  const { name } = personOf(id);
  const text =
    rootId === before.rootId
      ? reachTexts.widened(name)
      : reachTexts.viewingAs(firstName(rootId), name);
  pageAction('showNotice')(text, () => {
    restoreFilters(before);
    storeStartPerson(before.rootId);
    restoreBuds(buds);
    viewState.selectedId = null;
    pageAction('renderPanel')();
    redrawControls(true);
  });
}

function openWithoutCard(id: string, before: ViewBefore): void {
  restoreFilters(before);
  storeStartPerson(before.rootId);
  viewState.selectedId = id;
  redrawControls(false);
  showSelection();
  pageAction('showNotice')(reachTexts.unplaced(personOf(id).name));
}

function redrawControls(shouldRefit: boolean): void {
  pageAction('syncControls')();
  pageAction('render')(shouldRefit);
  pageAction('updateFiltersBadge')();
}

function restoreFilters({ branches, confirmations, reach, traits }: ViewBefore): void {
  Object.assign(viewState, { branches, confirmations, reach, traits });
}

function showSelection(): void {
  pageAction('renderPanel')();
  pageAction('updateHighlight')();
  showSelectedPerson();
}

function showWithFilters(id: string): void {
  if (isOutsideBranches(id)) {
    viewState.branches = allBranchIds();
  }
  widenFilters(id);
  redrawControls(false);
}

function widenFilters(id: string): void {
  if (!isListed(id)) {
    viewState.confirmations = confirmationsWith(id);
  }
  if (!isListed(id)) {
    viewState.traits = anyTrait;
  }
}

function widenTo(id: string): void {
  viewState.branches = allBranchIds();
  widenFilters(id);
  if (!isPersonInCanopy(id) && !growTo(id)) {
    viewState.reach = Reach.COMPLETE;
  }
  if (!isPersonInCanopy(id)) {
    storeStartPerson(family().startPersonId);
  }
  if (!isPersonInCanopy(id)) {
    growTo(id);
  }
}

type ViewBefore = Readonly<ViewState>;

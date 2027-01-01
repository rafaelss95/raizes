import { pageAction } from '#source/client/app/page-actions';
import { storeStartPerson } from '#source/client/app/start-person';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { usualLevels, isKeptByConfirmation } from '#source/client/controls/confirmation-filter';
import { allBranchIds, branchesOf } from '#source/client/family/branches';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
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

function isOutsideBranches(id: string): boolean {
  const branches = branchesOf(id);
  return branches != null && !branches.some((branch) => viewState.branches.includes(branch));
}

function isOutsideFilters(id: string): boolean {
  return isOutsideBranches(id) || !isKeptByConfirmation(id);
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
    offerReturn(id, before);
  }
}

function openInFan(id: string): void {
  viewState.selectedId = id;
  if (isShown(id)) {
    showSelection();
    return;
  }
  pageAction('renderPanel')();
  pageAction('updateHighlight')();
}

function openInGenerations(id: string): void {
  if (isOutsideFilters(id)) {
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

function offerReturn(id: string, before: ViewBefore): void {
  const { rootId } = viewState;
  const { name } = personOf(id);
  const text =
    rootId === before.rootId
      ? reachTexts.widened(name)
      : reachTexts.viewingAs(firstName(rootId), name);
  pageAction('showNotice')(text, () => {
    viewState.reach = before.reach;
    viewState.branches = before.branches;
    storeStartPerson(before.rootId);
    viewState.selectedId = null;
    pageAction('renderPanel')();
    redrawControls(true);
  });
}

function openWithoutCard(id: string, before: ViewBefore): void {
  viewState.reach = before.reach;
  viewState.branches = before.branches;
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

function showSelection(): void {
  pageAction('renderPanel')();
  pageAction('updateHighlight')();
  showSelectedPerson();
}

function showWithFilters(id: string): void {
  if (isOutsideBranches(id)) {
    viewState.branches = allBranchIds();
  }
  if (!isKeptByConfirmation(id)) {
    viewState.confirmations = usualLevels;
  }
  redrawControls(false);
}

function widenTo(id: string): void {
  viewState.branches = allBranchIds();
  if (!isPersonInCanopy(id)) {
    viewState.reach = Reach.COMPLETE;
  }
  if (!isPersonInCanopy(id)) {
    storeStartPerson(family().startPersonId);
  }
  if (!isPersonInCanopy(id)) {
    growTo(id);
  }
}

type ViewBefore = { branches: ReadonlyArray<string>; reach: Reach; rootId: string };

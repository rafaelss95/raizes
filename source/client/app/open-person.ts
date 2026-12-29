import { pageAction } from '#source/client/app/page-actions';
import { currentStartPersonId, storeStartPerson } from '#source/client/app/start-person';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { searchHits } from '#source/client/controls/search-hits';
import { allBranchIds, branchesOf } from '#source/client/family/branches';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { isCanopyView, isReadingView, readingPane } from '#source/client/page/areas';
import { elementOf } from '#source/client/page/dom';
import { selectPerson } from '#source/client/panel/person-panel';
import { reachTexts } from '#source/client/texts/controls-texts';
import { growTo, isPersonInCanopy } from '#source/client/tree/canopy';
import { currentLayout } from '#source/client/tree/layout-store';
import { focusOnPerson, showSelectedPerson } from '#source/client/tree/viewport';
import { focusFamily } from '#source/client/views/family-view';
import { captureFaces, enterView } from '#source/client/views/view-motion';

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
  }
}

export function runSearch(): void {
  viewState.query = elementOf('search', HTMLInputElement).value;
  const searchText = viewState.query.trim();
  const found = searchText.length === 0 ? null : searchHits(family().people, searchText).at(0)?.id;
  if (found == null) {
    pageAction('render')(false);
    return;
  }
  if (!isShown(found)) {
    viewState.rootId = currentStartPersonId();
    viewState.branches = allBranchIds();
    if (personOf(found).isCollateral === true) {
      viewState.reach = Reach.COMPLETE;
    }
  }
  viewState.selectedId = found;
  pageAction('syncControls')();
  pageAction('render')(true);
  pageAction('renderPanel')();
  focusOnPerson(found);
}

export function setRootPerson(id: string): void {
  const faces = captureFaces();
  storeStartPerson(id);
  if (isReadingView()) {
    viewState.focusedId = null;
  }
  pageAction('syncControls')();
  pageAction('render')(true);
  pageAction('renderPanel')();
  enterView(faces);
}

function isShown(id: string): boolean {
  if (isCanopyView()) {
    return isPersonInCanopy(id);
  }
  return isReadingView() || currentLayout()?.positions.has(id) === true;
}

function openInCanopy(id: string): void {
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
  const branches = branchesOf(id);
  const isOutside =
    branches != null && !branches.some((branch) => viewState.branches.includes(branch));
  if (isOutside) {
    viewState.branches = allBranchIds();
    redrawControls(false);
  } else {
    pageAction('render')(false);
  }
  selectPerson(id);
  readingPane()
    .querySelector(`[data-person-row="${CSS.escape(id)}"]`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

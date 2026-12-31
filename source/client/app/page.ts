import type { LoadedEntries } from '#source/client/tree-changes/changes-client';
import { readAddress, startAddress } from '#source/client/app/address';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { openPerson, setRootPerson } from '#source/client/app/open-person';
import { showWindows } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { addressOf, addressState, shownAddress } from '#source/client/app/page-address';
import { highlightView, render } from '#source/client/app/render';
import { hasChosenStart, loadStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { startContextMenu } from '#source/client/context-menu/context-menu';
import { hideHelpTooltip } from '#source/client/controls/help-tooltips';
import { startControls } from '#source/client/controls/start-controls';
import { startEmptyingDialogs } from '#source/client/dialogs/closed-dialogs';
import { isScrollLocked } from '#source/client/dialogs/scroll-lock';
import { startDiscoveries } from '#source/client/discoveries/discoveries-dialog';
import { startExport } from '#source/client/export/export-dialog';
import { startDates } from '#source/client/family-dates/dates-dialog';
import { familyOrNull } from '#source/client/family/family-file';
import { isGuest } from '#source/client/family/family-store';
import { startKinshipDialog } from '#source/client/kinship-dialog/kinship-dialog';
import { startFallingLeaves } from '#source/client/motion/falling-leaves';
import { startNotifications } from '#source/client/notifications/notifications-dialog';
import { viewportElement } from '#source/client/page/areas';
import { elementOf } from '#source/client/page/dom';
import { renderPanel, selectPerson, startPersonPanel } from '#source/client/panel/person-panel';
import { startPeople } from '#source/client/people/people-dialog';
import { startPhoto } from '#source/client/photos/photo-dialog';
import { startQuestions } from '#source/client/questions/questions-dialog';
import { startBook } from '#source/client/scenes/book/book-dialog';
import { startDocuments } from '#source/client/scenes/documents/document-dialog';
import { startJourney } from '#source/client/scenes/journey/journey-dialog';
import { startMap } from '#source/client/scenes/map/map-view';
import { startOpening } from '#source/client/scenes/opening/opening-film';
import { startShare } from '#source/client/scenes/share/share';
import { startFireflies } from '#source/client/scenes/timeline/fireflies';
import { startTimeline } from '#source/client/scenes/timeline/timeline';
import { startTree3D } from '#source/client/scenes/tree-3d/tree-3d';
import { startStories } from '#source/client/stories/stories-dialog';
import { startSuggestions } from '#source/client/suggestions/suggestions-dialog';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { startEdit } from '#source/client/tree-changes/edit-dialog';
import { startHistory } from '#source/client/tree-changes/history-dialog';
import { startCanopy } from '#source/client/tree/canopy';
import { cancelDrag, hasMapMoved, startPointer } from '#source/client/tree/pointer';
import { focusRoot, frameView, moveView, viewScale, zoomAt } from '#source/client/tree/viewport';
import { setFamilyFocus, startFamilyView } from '#source/client/views/family-view';
import {
  clearFanFamily,
  highlightFanFamilies,
  isFanFamilyChosen,
  startFanView,
} from '#source/client/views/fan-view';
import { startGenerationsView } from '#source/client/views/generations-view';
import { isFamilyView, isMapView } from '#source/client/views/shown-view';
import { applyViewLayout, startViewSwitch, switchView } from '#source/client/views/switch-view';
import { enterView, redrawWithMotion } from '#source/client/views/view-motion';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';

const withoutChanges: LoadedEntries = { entries: [], failure: null };
const FIRST_FRAME_DELAY_IN_MILLISECONDS = 50;

function applyAddress(): AddressPerson {
  const address = addressState(location.search);
  const { branches, confirmations, hasDetails, legendFilter, mapEra } = address;
  const { mapSheet, personId, reach, rootId, view } = address;
  Object.assign(viewState, { branches, confirmations, legendFilter, mapEra });
  Object.assign(viewState, { mapSheet, reach, rootId, view });
  viewState.focusedId = null;
  viewState.selectedId = null;
  return { hasDetails, personId };
}

function closeFamilyActions(): void {
  if (isGuest()) {
    registerPageActions({
      openBook: ignorePress,
      openSuggestion: ignorePress,
      openSuggestions: ignorePress,
    });
  }
}

function ignorePress(): void {
  hideHelpTooltip();
}

function loadFamily(linkedPersonId: string | null, loaded: LoadedEntries): void {
  const family = familyOrNull(elementOf('family-data', HTMLScriptElement).text);
  if (family == null) {
    throw new UnreadableFamilyError();
  }
  setBuiltFamily(family, loaded);
  loadStartPerson(location.hostname, linkedPersonId);
  if (isGuest()) {
    setViewer(null);
  }
}

function openAddressPerson({ hasDetails, personId }: AddressPerson): void {
  if (personId == null) {
    return;
  }
  openPerson(personId);
  if (isMapView() || (hasDetails && isFamilyView())) {
    selectPerson(personId);
  }
}

function openFirstScreen(person: AddressPerson): void {
  const { windows } = addressState(location.search);
  if (person.personId != null || windows.size > 0) {
    openAddressPerson(person);
    showWindows(windows);
  } else if (!hasChosenStart() && !isGuest()) {
    pageAction('openStartPicker')();
  } else if (storedText(StorageKey.OPENING) == null) {
    pageAction('showOpening')(pageAction('showHint'));
  } else {
    pageAction('showHint')();
    requestAnimationFrame(() => {
      enterView();
    });
  }
}

function registerActions(): void {
  registerPageActions({
    cancelDrag,
    clearFanFamily,
    enterView,
    focusRoot,
    frameView,
    hasMapMoved,
    highlightFanFamilies,
    isFanFamilyChosen,
    moveView,
    openPerson,
    redrawWithMotion,
    render,
    renderPanel,
    selectPerson,
    setRootPerson,
    switchView,
    updateHighlight: highlightView,
    viewScale,
    zoomAt,
  });
}

function showAddress(): void {
  const address = addressState(location.search);
  if (addressOf({ ...address, windows: new Map() }) !== shownAddress(new Map())) {
    showPlace();
  }
  showWindows(address.windows);
}

function showPlace(): void {
  const person = applyAddress();
  applyViewLayout();
  pageAction('syncControls')();
  if (isFamilyView()) {
    setFamilyFocus(viewState.rootId);
  }
  renderPanel();
  render(true);
  pageAction('updateFiltersBadge')();
  openAddressPerson(person);
}

function startFamilyWindows(): void {
  startPersonPanel();
  startKinshipDialog();
  startPeople();
  startPhoto();
  startDates();
  startBook();
  startExport();
  startQuestions();
  startDiscoveries();
  startStories();
  startEmptyingDialogs();
  if (!isGuest()) {
    startNotifications();
  }
  startSuggestions();
  startEdit();
  startHistory();
}

export function startPage(
  linkedPersonId: string | null = null,
  loaded: LoadedEntries = withoutChanges,
): void {
  loadFamily(linkedPersonId, loaded);
  registerActions();
  const viewport = viewportElement();
  startFallingLeaves(viewport);
  startCanopy();
  startFamilyView();
  startGenerationsView();
  startFanView();
  startMap();
  startViewSwitch();
  startPointer({ isScrollLocked });
  startFamilyWindows();
  startOpening();
  startDocuments();
  startJourney();
  startTimeline();
  startFireflies(viewport);
  startShare();
  startTree3D();
  startContextMenu();
  const person = applyAddress();
  startControls();
  closeFamilyActions();
  startAddress(showAddress);
  readAddress(() => {
    applyViewLayout();
    pageAction('syncControls')();
    render(true);
    setTimeout(frameView, FIRST_FRAME_DELAY_IN_MILLISECONDS);
    openFirstScreen(person);
    if (loaded.entries == null) {
      pageAction('showToast')(treeChangesTexts.failureAtStart);
    }
  });
}

type AddressPerson = { hasDetails: boolean; personId: string | null };

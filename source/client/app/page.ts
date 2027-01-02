import type { Visitor } from '#source/client/access/access-client';
import type { FamilyUpdate } from '#source/client/family/family-types';
import type { LoadedDocuments } from '#source/client/scenes/documents/documents-client';
import type { LoadedEntries } from '#source/client/tree-changes/changes-client';
import { readAddress, startAddress } from '#source/client/app/address';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { startParts } from '#source/client/app/lazy-parts';
import { openPerson, setRootPerson } from '#source/client/app/open-person';
import { showWindows } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { addressOf, addressState, shownAddress } from '#source/client/app/page-address';
import { pageParts } from '#source/client/app/page-parts';
import { highlightView, render } from '#source/client/app/render';
import { hasChosenStart, loadStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { startLongPress } from '#source/client/context-menu/long-press';
import { hideHelpNote } from '#source/client/controls/help-note';
import { startControls } from '#source/client/controls/start-controls';
import { isTreeSearched } from '#source/client/controls/tree-matches';
import { familyOrNull } from '#source/client/family/family-file';
import { isGuest } from '#source/client/family/family-store';
import { startFallingLeaves } from '#source/client/motion/falling-leaves';
import { viewportElement } from '#source/client/page/areas';
import { elementOf } from '#source/client/page/dom';
import {
  leavePanel,
  renderPanel,
  selectPerson,
  startPersonPanel,
} from '#source/client/panel/person-panel';
import { withLoadedDocuments } from '#source/client/scenes/documents/documents-client';
import { startThumbnails } from '#source/client/scenes/documents/picture-state';
import { startFireflies } from '#source/client/scenes/timeline/fireflies';
import { CHANGES_FAILURE_TEXT } from '#source/client/texts/tree-news-texts';
import { expectVisitor, isLinkToView, welcomeVisitor } from '#source/client/tour/tour-memory';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { redrawInPlace, startCanopy } from '#source/client/tree/canopy';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { cancelDrag, hasMapMoved, startPointer } from '#source/client/tree/pointer';
import { focusRoot, frameView, moveView, viewScale, zoomAt } from '#source/client/tree/viewport';
import { setFamilyFocus, startFamilyView } from '#source/client/views/family-view';
import { clearFanFamily, isFanFamilyChosen } from '#source/client/views/fan-families';
import { highlightFanFamilies, startFanView } from '#source/client/views/fan-view';
import { startGenerationsView } from '#source/client/views/generations-view';
import { isFamilyView, isFocusView, isMapView } from '#source/client/views/shown-view';
import { applyViewLayout, startViewSwitch, switchView } from '#source/client/views/switch-view';
import { enterView, redrawWithMotion } from '#source/client/views/view-motion';
import { startEmptyingWindows } from '#source/client/windows/closed-windows';
import { isScrollLocked } from '#source/client/windows/scroll-lock';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';

const withoutChanges: LoadedEntries = { active: [], entries: [], failure: null };
const FIRST_FRAME_DELAY_IN_MILLISECONDS = 50;

function applyAddress(): AddressPerson {
  const address = addressState(location.search);
  const { branches, confirmations, hasDetails, traits } = address;
  const { mapSheet, personId, reach, rootId, view } = address;
  Object.assign(viewState, { branches, confirmations, traits });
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
  hideHelpNote();
}

function loadFamily({ documents, linkedPersonId, loaded, updates }: FamilyAnswers): void {
  const family = familyOrNull(elementOf('family-data', HTMLScriptElement).text);
  if (family == null) {
    throw new UnreadableFamilyError();
  }
  setBuiltFamily({ ...withLoadedDocuments(family, documents), updates }, loaded);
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
  if (isMapView() || (hasDetails && isFocusView())) {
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
  } else if (storedText(StorageKey.OPENING) == null && !isLinkToView()) {
    pageAction('showOpening')(welcomeVisitor);
  } else {
    welcomeVisitor();
    requestAnimationFrame(() => enterView());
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
    leavePanel,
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
  const canopy = currentCanopy();
  const { rootId, view } = viewState;
  const person = applyAddress();
  const isSameTree = rootId === viewState.rootId && view === viewState.view;
  applyViewLayout();
  pageAction('syncControls')();
  if (isFamilyView()) {
    setFamilyFocus(viewState.rootId);
  }
  renderPanel();
  if (canopy == null || !isSameTree || isTreeSearched()) {
    render(true);
  } else {
    redrawInPlace(canopy);
  }
  pageAction('updateFiltersBadge')();
  openAddressPerson(person);
}

function startFamilyWindows(): void {
  startPersonPanel();
  startEmptyingWindows();
  if (!isGuest()) {
    elementOf('notifications-button', HTMLElement).addEventListener('click', () =>
      pageAction('toggleNotifications')(),
    );
  }
}

export function startPage(answers: Partial<StartAnswers> = {}): void {
  const {
    documents = null,
    linkedPersonId = null,
    loaded = withoutChanges,
    updates = [],
    visitor = null,
  } = answers;
  expectVisitor(visitor);
  loadFamily({ documents, linkedPersonId, loaded, updates });
  registerActions();
  const viewport = viewportElement();
  startFallingLeaves(viewport);
  startCanopy();
  startFamilyView();
  startGenerationsView();
  startFanView();
  startViewSwitch();
  startPointer({ isScrollLocked });
  startFamilyWindows();
  startThumbnails();
  startFireflies(viewport);
  const person = applyAddress();
  startLongPress();
  startControls();
  startParts(pageParts, closeFamilyActions);
  startAddress(showAddress);
  readAddress(() => {
    applyViewLayout();
    pageAction('syncControls')();
    render(true);
    setTimeout(frameView, FIRST_FRAME_DELAY_IN_MILLISECONDS);
    openFirstScreen(person);
    if (loaded.entries == null) {
      pageAction('showToast')(CHANGES_FAILURE_TEXT);
    }
  });
}

type AddressPerson = { hasDetails: boolean; personId: string | null };

type ExpectedVisitor = { visitor: Promise<Visitor> | null };

type FamilyAnswers = {
  documents: LoadedDocuments | null;
  linkedPersonId: string | null;
  loaded: LoadedEntries;
  updates: ReadonlyArray<FamilyUpdate>;
};

type StartAnswers = ExpectedVisitor & FamilyAnswers;

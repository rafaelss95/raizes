import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { ViewId, viewState } from '#source/client/app/view-state';
import { ExportScreen } from '#source/client/export/export-screens';
import { OpeningScreen } from '#source/client/features/opening/opening-screen';
import { isMotionReduced } from '#source/client/page/dom';
import { focusedElement, returnFocus } from '#source/client/scenes/camera/window-motion';
import { followPath, OpeningPath } from '#source/client/scenes/opening/opening-paths';
import { OpeningBeginning, shownOpening } from '#source/client/scenes/opening/shown-opening';
import { registerScene } from '#source/client/windows/register-screen';

const ARRIVAL_DELAY_IN_MILLISECONDS = 260;
const SEEN_TEXT = 'seen';
const visit: OpeningVisit = {
  arrivalTimer: null,
  count: 0,
  isOpen: false,
  onClose: null,
  opener: null,
};

export function closeOpening(view: ViewId | null = null): void {
  leaveOpening(() => {
    if (view != null || !isMotionReduced()) {
      enterTree(view);
    }
    returnFocus(visit.opener);
    visit.onClose?.();
  });
}

export function openingPersonId(): string | null {
  return shownOpening.current()?.id ?? null;
}

export function showOpening(onClose: () => void): void {
  openOpening(OpeningBeginning.FILM, onClose);
}

export function startOpening(): void {
  registerPageActions({ showOpening, showPaths });
  registerScene({
    close: () => closeOpening(),
    name: WindowName.OPENING,
    open: () => showOpening(pageAction('showHint')),
    screen: OpeningScreen,
  });
}

function choosePath(path: OpeningPath): void {
  const { onClose } = visit;
  switch (path) {
    case OpeningPath.DOCUMENTS:
    case OpeningPath.LINEAGE:
    case OpeningPath.STORIES:
      leaveOpening(() => followPath(path, () => showPaths(onClose)));
      break;
    case OpeningPath.TREE:
      closeOpening(ViewId.CANOPY);
      break;
  }
}

function enterTree(view: ViewId | null): void {
  if (view == null || view === viewState.view) {
    pageAction('enterView')();
  } else {
    pageAction('switchView')(view, true);
  }
}

function leaveOpening(arrive: () => void): void {
  if (!visit.isOpen) {
    return;
  }
  visit.isOpen = false;
  closedWindow(WindowName.OPENING);
  if (isMotionReduced()) {
    arrive();
  } else {
    visit.arrivalTimer = setTimeout(arrive, ARRIVAL_DELAY_IN_MILLISECONDS);
  }
}

function openOpening(beginning: OpeningBeginning, onClose: (() => void) | null): void {
  clearTimeout(visit.arrivalTimer ?? undefined);
  Object.assign(visit, {
    count: visit.count + 1,
    isOpen: true,
    onClose,
    opener: shownOpening.current() == null ? focusedElement() : visit.opener,
  });
  shownOpening.change({
    beginning,
    id: currentStartPersonId(),
    number: visit.count,
    onChoose: choosePath,
    onClose: () => closeOpening(),
    onShare: () => pageAction('openExport')(ExportScreen.IMAGE),
  });
  openedWindow(WindowName.OPENING);
  storeText(StorageKey.OPENING, SEEN_TEXT);
}

function showPaths(onClose: (() => void) | null): void {
  openOpening(OpeningBeginning.END, onClose);
}

type OpeningVisit = {
  arrivalTimer: ReturnType<typeof setTimeout> | null;
  count: number;
  isOpen: boolean;
  onClose: (() => void) | null;
  opener: HTMLElement | null;
};

import { watchSession } from '#source/client/app/api-client';
import { startFileLinks } from '#source/client/app/file-links';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { openAppearance, startAppearance } from '#source/client/controls/appearance-window';
import { startDrawerSpace } from '#source/client/controls/drawer-space';
import { startFilterSelects, syncFilterSelects } from '#source/client/controls/filter-selects';
import { updateFiltersBadge } from '#source/client/controls/filters-badge';
import { startFilterFields, startFiltersDrawer } from '#source/client/controls/filters-drawer';
import { startFullScreen } from '#source/client/controls/full-screen';
import { startHelpTooltips } from '#source/client/controls/help-tooltips';
import { startIconTooltips } from '#source/client/controls/icon-tooltips';
import { startLegendPopup } from '#source/client/controls/legend-popup';
import { startMenu } from '#source/client/controls/menu';
import {
  showHint,
  showNotice,
  showSessionEnded,
  showToast,
  startHint,
  startNotice,
  startToast,
} from '#source/client/controls/messages';
import { startProbablePeople } from '#source/client/controls/probable-people-button';
import {
  closeSelects,
  enhanceSelect,
  startSelects,
  syncSelects,
} from '#source/client/controls/select-menu';
import { startHeaderSize, startTopSearch } from '#source/client/controls/top-search';
import { startTreeGestures, startViewResize } from '#source/client/controls/tree-gestures';
import { elementOf } from '#source/client/page/dom';
import { startDiscardConfirmation } from '#source/client/windows/discard-confirmation';
import { startFitWindows } from '#source/client/windows/fit-windows';
import { startScrollBlocking } from '#source/client/windows/scroll-blocking';
import { startScrollLock } from '#source/client/windows/scroll-lock';
import { startVirtualKeyboard } from '#source/client/windows/virtual-keyboard';

export function startControls(): void {
  registerControlActions();
  startFilters();
  startSurfaces();
}

function registerControlActions(): void {
  registerPageActions({
    closeSelects,
    openAppearance,
    showHint,
    showNotice,
    showToast,
    syncControls,
    updateFiltersBadge,
  });
}

function startFilters(): void {
  startFilterFields();
  startAppearance();
  startViewResize();
  startFilterSelects();
  startHelpTooltips();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  startSelects();
}

function startSurfaces(): void {
  startToast();
  startFullScreen();
  startDrawerSpace();
  startFiltersDrawer();
  startLegendPopup();
  startProbablePeople();
  startScrollLock();
  startScrollBlocking();
  startFitWindows();
  startTreeGestures();
  startIconTooltips();
  startVirtualKeyboard();
  startDiscardConfirmation();
  startTopSearch();
  startHeaderSize();
  startNotice();
  watchSession(showSessionEnded);
  startFileLinks();
  startHint();
  startMenu();
  elementOf('suggestion-button', HTMLElement).addEventListener('click', () =>
    pageAction('openSuggestion')(null),
  );
}

function syncControls(): void {
  elementOf('reach-select', HTMLSelectElement).value = viewState.reach;
  syncFilterSelects();
  syncSelects();
}

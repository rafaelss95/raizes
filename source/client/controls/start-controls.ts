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
import {
  startLegendFilters,
  startLegendPopup,
  syncLegendButtons,
} from '#source/client/controls/legend-filters';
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
import {
  closeSelects,
  enhanceSelect,
  startSelects,
  syncSelects,
} from '#source/client/controls/select-menu';
import { startHeaderSize, startTopSearch } from '#source/client/controls/top-search';
import { startTreeGestures, startViewResize } from '#source/client/controls/tree-gestures';
import {
  confirmDiscard,
  startDiscardConfirmation,
} from '#source/client/dialogs/discard-confirmation';
import { startFitDialogs } from '#source/client/dialogs/fit-dialogs';
import { startScrollBlocking } from '#source/client/dialogs/scroll-blocking';
import { startScrollLock, syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { startVirtualKeyboard } from '#source/client/dialogs/virtual-keyboard';
import { elementOf } from '#source/client/page/dom';

export function startControls(): void {
  registerControlActions();
  startFilters();
  startSurfaces();
}

function registerControlActions(): void {
  registerPageActions({
    closeSelects,
    confirmDiscard,
    enhanceSelect,
    openAppearance,
    showHint,
    showNotice,
    showToast,
    syncControls,
    syncScrollLock,
    syncSelects,
    updateFiltersBadge,
  });
}

function startFilters(): void {
  startFilterFields();
  startAppearance();
  startViewResize();
  startLegendFilters();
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
  startScrollLock();
  startScrollBlocking();
  startFitDialogs();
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
  elementOf('suggestion-button', HTMLElement).addEventListener('click', () => {
    pageAction('openSuggestion')(null);
  });
}

function syncControls(): void {
  syncLegendButtons();
  elementOf('reach-select', HTMLSelectElement).value = viewState.reach;
  syncFilterSelects();
  syncSelects();
}

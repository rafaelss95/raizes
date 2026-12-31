import { watchSession } from '#source/client/app/api-client';
import { startFileLinks } from '#source/client/app/file-links';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { startArchive } from '#source/client/archive/archive-dialog';
import { startBranchesSelect, syncBranches } from '#source/client/controls/branches-select';
import { startDrawerSpace } from '#source/client/controls/drawer-space';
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
import { startTheme } from '#source/client/controls/theme';
import { startHeaderSize, startTopSearch } from '#source/client/controls/top-search';
import { startTreeGestures, startViewResize } from '#source/client/controls/tree-gestures';
import {
  confirmDiscard,
  startDiscardConfirmation,
} from '#source/client/dialogs/discard-confirmation';
import { startFitDialogs } from '#source/client/dialogs/fit-dialogs';
import { openListDialog, startListDialogs } from '#source/client/dialogs/list-dialogs';
import { startScrollBlocking } from '#source/client/dialogs/scroll-blocking';
import { startScrollLock, syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { openStartPicker, startStartPicker } from '#source/client/dialogs/start-picker';
import { startVirtualKeyboard } from '#source/client/dialogs/virtual-keyboard';
import { startAttachments } from '#source/client/forms/attachments';
import { startHypothesisForm } from '#source/client/forms/hypothesis-form';
import {
  chosenSenderName,
  focusSenderName,
  rememberSender,
  setUpSender,
  startSender,
} from '#source/client/forms/sender';
import { openSuggestion, startSuggestionForm } from '#source/client/forms/suggestion-form';
import { elementOf } from '#source/client/page/dom';

const EVERY_LEVEL = 'all';

export function startControls(): void {
  registerControlActions();
  startFilters();
  startForms();
  startSurfaces();
}

function registerControlActions(): void {
  registerPageActions({
    chosenSenderName,
    closeSelects,
    confirmDiscard,
    enhanceSelect,
    focusSenderName,
    openListDialog,
    openStartPicker,
    openSuggestion,
    rememberSender,
    setUpSender,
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
  startTheme();
  startViewResize();
  startLegendFilters();
  startBranchesSelect();
  startHelpTooltips();
  enhanceSelect(elementOf('confirmation-select', HTMLSelectElement), false);
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  enhanceSelect(elementOf('suggestion-person', HTMLSelectElement), true);
  enhanceSelect(elementOf('hypothesis-action', HTMLSelectElement), false);
  startSelects();
}

function startForms(): void {
  startSuggestionForm();
  startToast();
  startSender();
  startFullScreen();
  startAttachments();
  startDrawerSpace();
  startHypothesisForm();
}

function startSurfaces(): void {
  startFiltersDrawer();
  startLegendPopup();
  startScrollLock();
  startScrollBlocking();
  startFitDialogs();
  startTreeGestures();
  startListDialogs();
  startArchive();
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
  startStartPicker();
}

function syncControls(): void {
  syncLegendButtons();
  elementOf('confirmation-select', HTMLSelectElement).value = viewState.confirmation ?? EVERY_LEVEL;
  elementOf('reach-select', HTMLSelectElement).value = viewState.reach;
  syncBranches();
  syncSelects();
}

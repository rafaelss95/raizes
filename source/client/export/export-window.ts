import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { closestElement, ignoreFailure } from '#source/client/controls/elements';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { exportOptionsHtml } from '#source/client/export/export-options';
import {
  ExportScreen,
  exportScreenOrNull,
  isFamilyScreen,
} from '#source/client/export/export-screens';
import { showFileExport } from '#source/client/export/file-export';
import { forgetImage, showImageExport, startImageExport } from '#source/client/export/image-export';
import { forgetPrint, showPrintExport, startPrintExport } from '#source/client/export/print-export';
import { isGuest } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { moveFocusInside } from '#source/client/scenes/camera/dialog-motion';
import { openingPersonId } from '#source/client/scenes/opening/opening-film';
import { exportOptionTexts } from '#source/client/texts/export-window-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const sheet = { element: 'export-modal', name: WindowName.EXPORT };
const keyAnswers = new Map<string, (event: KeyboardEvent) => void>([
  [
    'Escape',
    (): void => {
      closeSheet(sheet);
    },
  ],
  [
    'Tab',
    (event): void => {
      moveFocusInside(elementOf(sheet.element, HTMLElement), event);
    },
  ],
]);
const screenElements: Readonly<Record<ExportScreen, ReadonlyArray<string>>> = {
  [ExportScreen.FILE]: ['export-file', 'export-file-foot'],
  [ExportScreen.HOME]: ['export-home'],
  [ExportScreen.IMAGE]: ['share-body', 'share-foot'],
  [ExportScreen.PRINT]: ['print-body', 'print-foot'],
};

export function startExport(): void {
  registerPageActions({ openExport });
  startSheet(sheet, openExport);
  startImageExport();
  startPrintExport();
  const dialog = elementOf(sheet.element, HTMLElement);
  dialog.addEventListener('close', forgetScreens);
  elementOf('export-back', HTMLElement).addEventListener('click', () => {
    openExport();
    dialog.focus({ preventScroll: true });
  });
  elementOf('export-home', HTMLElement).addEventListener('click', (event) => {
    const option = closestElement(event, 'button');
    if (option == null) {
      return;
    }
    const { dossier, report, screen } = option.dataset;
    if (dossier != null) {
      closeSheet(sheet);
      pageAction('openDossier')(viewState.rootId);
    } else if (report == null) {
      openExport(screen);
    } else {
      closeSheet(sheet);
      pageAction('openReport')(report);
    }
  });
  elementOf('opening-share', HTMLElement).addEventListener('click', () => {
    openExport(ExportScreen.IMAGE);
  });
  document.addEventListener('keydown', answerKey, true);
}

function answerKey(event: KeyboardEvent): void {
  if (!isSheetOpen(sheet)) {
    return;
  }
  const answer = keyAnswers.get(event.key);
  if (answer != null) {
    event.stopImmediatePropagation();
    answer(event);
  }
}

function forgetScreens(): void {
  forgetImage();
  forgetPrint();
}

function openExport(value: string = ExportScreen.HOME): void {
  const asked = exportScreenOrNull(value) ?? ExportScreen.HOME;
  const screen = isGuest() && isFamilyScreen(asked) ? ExportScreen.HOME : asked;
  forgetScreens();
  showScreen(screen);
  showSheet(sheet, screen);
  switch (screen) {
    case ExportScreen.FILE:
      showFileExport();
      break;
    case ExportScreen.HOME:
      elementOf('export-home', HTMLElement).innerHTML = exportOptionsHtml();
      break;
    case ExportScreen.IMAGE:
      showImage().catch(ignoreFailure);
      break;
    case ExportScreen.PRINT:
      showPrintExport(viewState.rootId).catch(ignoreFailure);
      break;
  }
}

async function showImage(): Promise<void> {
  const isShown = await showImageExport(openingPersonId() ?? viewState.rootId);
  if (!isShown) {
    closeSheet(sheet);
  }
}

function showScreen(screen: ExportScreen): void {
  for (const name of Object.values(screenElements).flat()) {
    elementOf(name, HTMLElement).hidden = !screenElements[screen].includes(name);
  }
  const isHome = screen === ExportScreen.HOME;
  elementOf('export-back', HTMLElement).hidden = isHome || openingPersonId() != null;
  elementOf('export-title', HTMLElement).textContent = isHome
    ? pageCopy.exportTree
    : exportOptionTexts[screen].name;
}

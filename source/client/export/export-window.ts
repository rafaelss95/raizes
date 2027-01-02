import { showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import {
  ExportScreen,
  exportScreenOrNull,
  isFamilyScreen,
} from '#source/client/export/export-screens';
import { preparePrints } from '#source/client/export/print-desk';
import { isGuest } from '#source/client/family/family-store';
import { ExportWindow } from '#source/client/features/export/export-window';
import { elementOf } from '#source/client/page/dom';
import { registerScreen } from '#source/client/windows/register-screen';

export function startExport(): void {
  registerPageActions({
    openExport: (screen = ExportScreen.HOME) => showWindow(WindowName.EXPORT, screen),
  });
  registerScreen({ name: WindowName.EXPORT, screen: ExportWindow, shownValue: preparedScreen });
  elementOf('opening-share', HTMLElement).addEventListener('click', () =>
    pageAction('openExport')(ExportScreen.IMAGE),
  );
}

function preparedScreen(value: string): ExportScreen {
  const asked = exportScreenOrNull(value) ?? ExportScreen.HOME;
  preparePrints();
  return isGuest() && isFamilyScreen(asked) ? ExportScreen.HOME : asked;
}

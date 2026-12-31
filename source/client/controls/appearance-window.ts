import type { Sheet } from '#source/client/dialogs/sheet';
import { WindowName } from '#source/client/app/open-windows';
import { startTextSizeChoice } from '#source/client/controls/text-size-choice';
import { startTheme } from '#source/client/controls/theme';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';

const sheet: Sheet = { element: 'appearance-modal', name: WindowName.APPEARANCE };

export function openAppearance(): void {
  showSheet(sheet);
}

export function startAppearance(): void {
  startTheme();
  startTextSizeChoice();
  startSheet(sheet, openAppearance);
}

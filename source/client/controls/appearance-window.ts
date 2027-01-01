import type { Sheet } from '#source/client/windows/sheet';
import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { startTextSizeChoice } from '#source/client/controls/text-size-choice';
import { startThemeChoice } from '#source/client/controls/theme-choice';
import { showSheet, startSheet } from '#source/client/windows/sheet';

const sheet: Sheet = { element: 'appearance-modal', name: WindowName.APPEARANCE };

function openAppearance(): void {
  showSheet(sheet);
}

export function startAppearance(): void {
  registerPageActions({ openAppearance });
  startThemeChoice();
  startTextSizeChoice();
  startSheet(sheet, openAppearance);
}

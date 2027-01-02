import type { Sheet } from '#source/client/windows/sheet';
import { closeSelects } from '#source/client/controls/select-menu';
import { confirmDiscard } from '#source/client/windows/discard-confirmation';
import { closeSheet, isSheetOpen } from '#source/client/windows/sheet';

export function closeFormSheet(sheet: Sheet, form: string): void {
  const close = (): void => {
    closeSelects();
    closeSheet(sheet);
  };
  if (isSheetOpen(sheet) && !confirmDiscard(form, close)) {
    close();
  }
}

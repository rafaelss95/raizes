import type { WindowName } from '#source/client/app/open-windows';
import type { Sheet } from '#source/client/windows/sheet';
import { takePlaceOf } from '#source/client/windows/register-screen';
import { arriveInPlace, leaveInPlace } from '#source/client/windows/sheet';

export function takePlaceOfScreen(sheet: Sheet, screen: WindowName): void {
  takePlaceOf(sheet.name, screen);
  arriveInPlace(sheet);
}

export function takePlaceOfSheet(screen: WindowName, sheet: Sheet): void {
  leaveInPlace(sheet);
  takePlaceOf(screen, sheet.name);
}

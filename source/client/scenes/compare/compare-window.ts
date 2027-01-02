import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { CompareScreen } from '#source/client/features/compare/compare-screen';
import { comparedPair, pairValue } from '#source/client/scenes/compare/compare-state';
import { startPictureDecoder } from '#source/client/scenes/documents/sheet-pictures';
import { registerScreen } from '#source/client/windows/register-screen';

export function startCompare(): void {
  startPictureDecoder();
  registerScreen({
    name: WindowName.COMPARE,
    screen: CompareScreen,
    shownValue: (value) => pairValue(comparedPair(value).pair),
  });
  registerPageActions({ openCompare: (value = ''): void => showWindow(WindowName.COMPARE, value) });
}

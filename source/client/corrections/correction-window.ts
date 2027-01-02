import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import {
  beginCorrection,
  correctedText,
  openCorrection,
} from '#source/client/corrections/correction-flow';
import { CorrectionScreen } from '#source/client/features/corrections/correction-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startCorrection(): void {
  registerPageActions({ openCorrection });
  registerScreen({
    canOpen: (value) => correctedText(value) != null,
    name: WindowName.CORRECTION,
    screen: CorrectionScreen,
    shownValue: beginCorrection,
  });
}

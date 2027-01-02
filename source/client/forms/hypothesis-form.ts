import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { HypothesisScreen } from '#source/client/features/forms/hypothesis-screen';
import {
  beginReview,
  findHypothesis,
  openHypothesisReview,
} from '#source/client/forms/hypothesis-flow';
import { registerScreen } from '#source/client/windows/register-screen';

export function startHypothesisForm(): void {
  registerPageActions({ openHypothesisReview });
  registerScreen({
    canOpen: (id) => findHypothesis(id) != null,
    name: WindowName.HYPOTHESIS,
    screen: HypothesisScreen,
    shownValue: beginReview,
  });
}

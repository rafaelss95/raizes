import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { RecollectionScreen } from '#source/client/features/recollections/recollection-screen';
import { showRecollectionCard } from '#source/client/recollections/recollection-card-place';
import { offerCard } from '#source/client/recollections/recollection-flow';
import { registerScreen } from '#source/client/windows/register-screen';

export function startRecollections(): void {
  registerPageActions({
    offerRecollection: () => {
      offerCard().catch(ignoreFailure);
    },
    openRecollection: () => showWindow(WindowName.RECOLLECTION, ''),
  });
  registerScreen({ name: WindowName.RECOLLECTION, screen: RecollectionScreen });
  showRecollectionCard();
}

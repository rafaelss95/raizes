import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { ignoreFailure } from '#source/client/controls/elements';
import { RecollectionCard } from '#source/client/features/recollections/recollection-card';
import { RecollectionScreen } from '#source/client/features/recollections/recollection-screen';
import { elementOf } from '#source/client/page/dom';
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
  showIn(elementOf('recollection-card', HTMLElement), <RecollectionCard />);
}

import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { ViewId, viewState } from '#source/client/app/view-state';
import { KinshipScreen } from '#source/client/features/kinship/kinship-screen';
import { kinshipOpening } from '#source/client/kinship-window/kinship-opening';
import { addressOf, pairFrom, pairOf } from '#source/client/kinship-window/kinship-pair';
import { registerScreen, takePlaceOf } from '#source/client/windows/register-screen';

export function closeKinship(): void {
  closeWindow(WindowName.KINSHIP);
}

export function startKinship(): void {
  registerPageActions({
    openKinship: (id) => showWindow(WindowName.KINSHIP, pairInView(id)),
    openKinshipPair: (pair) => showWindow(WindowName.KINSHIP, pair),
  });
  registerScreen({
    name: WindowName.KINSHIP,
    screen: KinshipScreen,
    shownValue: (value) => {
      kinshipOpening.isFromPeople = openWindows().has(WindowName.PEOPLE);
      if (kinshipOpening.isFromPeople) {
        takePlaceOf(WindowName.KINSHIP, WindowName.PEOPLE);
      }
      return value.length === 0 ? pairInView(null) : addressOf(pairFrom(value));
    },
  });
}

function pairInView(id: string | null): string {
  const isFamily = viewState.view === ViewId.FAMILY;
  const personInView = id ?? viewState.selectedId ?? (isFamily ? viewState.focusedId : null);
  const first = currentStartPersonId();
  return addressOf(pairOf(first, personInView === first ? null : personInView));
}

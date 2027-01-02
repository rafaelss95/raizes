import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { PeopleScreen } from '#source/client/features/people/people-screen';
import { returnToFilter, startOpening } from '#source/client/people/people-opening';
import { kinshipSheet } from '#source/client/people/people-sheets';
import { takePlaceOfSheet } from '#source/client/windows/mixed-places';
import { registerScreen } from '#source/client/windows/register-screen';

export function startPeople(): void {
  registerPageActions({
    openPeople: (value = '') => showWindow(WindowName.PEOPLE, value),
    returnToPeople: () => {
      takeKinshipPlace();
      returnToFilter();
    },
  });
  registerScreen({
    name: WindowName.PEOPLE,
    prepare: (value) => {
      takeKinshipPlace();
      return startOpening(value);
    },
    screen: PeopleScreen,
  });
}

function takeKinshipPlace(): void {
  if (openWindows().has(WindowName.KINSHIP)) {
    takePlaceOfSheet(WindowName.PEOPLE, kinshipSheet);
  }
}

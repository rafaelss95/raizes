import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { findPerson } from '#source/client/family/family-store';
import { PhotoScreen } from '#source/client/features/photos/photo-screen';
import { chosenFile } from '#source/client/photos/chosen-file';
import { registerScreen } from '#source/client/windows/register-screen';

export function startPhoto(): void {
  registerPageActions({
    changePhoto: (personId, file) => {
      openPhoto(personId);
      chosenFile.change(file);
    },
    openPhoto,
  });
  registerScreen({
    canOpen: (personId) => findPerson(personId) != null,
    name: WindowName.PHOTO,
    screen: PhotoScreen,
    shownValue: (personId) => {
      chosenFile.change(null);
      return personId;
    },
  });
}

function openPhoto(personId: string): void {
  showWindow(WindowName.PHOTO, personId);
}

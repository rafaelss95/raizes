import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { isGuest, isKnownPerson } from '#source/client/family/family-store';
import { pathStartId } from '#source/client/family/path-level';
import { DossierScreen } from '#source/client/features/dossier/dossier-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startDossier(): void {
  registerScreen({
    canOpen: () => !isGuest(),
    name: WindowName.DOSSIER,
    screen: DossierScreen,
    shownValue: (value) => (isKnownPerson(value) ? value : pathStartId()),
  });
  registerPageActions({
    openDossier: (personId = ''): void => showWindow(WindowName.DOSSIER, personId),
  });
}

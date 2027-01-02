import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { AbsenceScreen } from '#source/client/features/absence/absence-screen';
import { canBeAbsent } from '#source/client/scenes/absence/absent-family';
import { focusedElement, returnFocus } from '#source/client/scenes/camera/window-motion';
import { registerScene } from '#source/client/windows/register-screen';

const visit: AbsenceVisit = { opener: null };

export function startAbsence(): void {
  registerPageActions({ openAbsence });
  registerScene({
    close: closeAbsence,
    name: WindowName.ABSENCE,
    open: openAbsence,
    screen: AbsenceScreen,
  });
}

function closeAbsence(): void {
  closedWindow(WindowName.ABSENCE);
  returnFocus(visit.opener);
}

function openAbsence(id: string): void {
  if (canBeAbsent(id)) {
    visit.opener = focusedElement();
    openedWindow(WindowName.ABSENCE, id);
  }
}

type AbsenceVisit = { opener: HTMLElement | null };

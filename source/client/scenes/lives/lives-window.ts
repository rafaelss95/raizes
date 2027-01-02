import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { LivesScreen } from '#source/client/features/lives/lives-screen';
import { focusedElement, returnFocus } from '#source/client/scenes/camera/window-motion';
import { registerScene } from '#source/client/windows/register-screen';

const visit: LivesVisit = { opener: null };

export function startLives(): void {
  registerPageActions({ openLives });
  registerScene({
    close: closeLives,
    name: WindowName.LIVES,
    open: openLives,
    screen: LivesScreen,
  });
}

function closeLives(): void {
  closedWindow(WindowName.LIVES);
  returnFocus(visit.opener);
}

function openLives(): void {
  visit.opener = focusedElement();
  openedWindow(WindowName.LIVES);
}

type LivesVisit = { opener: HTMLElement | null };

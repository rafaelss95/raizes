import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { DotsScreen } from '#source/client/features/family-dots/dots-screen';
import { focusedElement, returnFocus } from '#source/client/scenes/camera/window-motion';
import { registerScene } from '#source/client/windows/register-screen';

const visit: DotsVisit = { opener: null };

export function startDots(): void {
  registerPageActions({ openDots });
  registerScene({ close: closeDots, name: WindowName.DOTS, open: openDots, screen: DotsScreen });
}

function closeDots(): void {
  closedWindow(WindowName.DOTS);
  returnFocus(visit.opener);
}

function openDots(): void {
  visit.opener = focusedElement();
  openedWindow(WindowName.DOTS);
}

type DotsVisit = { opener: HTMLElement | null };

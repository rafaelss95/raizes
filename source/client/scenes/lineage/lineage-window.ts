import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { LineageScreen } from '#source/client/features/lineage/lineage-screen';
import { focusedElement, returnFocus } from '#source/client/scenes/camera/window-motion';
import { lineageOf } from '#source/client/scenes/lineage/lineage-steps';
import { registerScene } from '#source/client/windows/register-screen';

const visit: LineageVisit = { opener: null };

export function startLineage(): void {
  registerPageActions({ openLineage });
  registerScene({
    close: closeLineage,
    name: WindowName.LINEAGE,
    open: openLineage,
    screen: LineageScreen,
  });
}

function closeLineage(): void {
  closedWindow(WindowName.LINEAGE);
  returnFocus(visit.opener);
}

function openLineage(): void {
  if (lineageOf(currentStartPersonId()).steps.length > 0) {
    visit.opener = focusedElement();
    openedWindow(WindowName.LINEAGE);
  }
}

type LineageVisit = { opener: HTMLElement | null };

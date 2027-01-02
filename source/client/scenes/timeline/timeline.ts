import {
  closedWindow,
  openedWindow,
  openWindows,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { TimelineScreen } from '#source/client/features/timeline/timeline-screen';
import { registerScene } from '#source/client/windows/register-screen';

export function startTimeline(): void {
  registerPageActions({ openTimeline });
  registerScene({
    close: () => {
      if (openWindows().has(WindowName.TIMELINE)) {
        closedWindow(WindowName.TIMELINE);
      }
    },
    name: WindowName.TIMELINE,
    open: openTimeline,
    screen: TimelineScreen,
  });
}

function openTimeline(): void {
  openedWindow(WindowName.TIMELINE);
}

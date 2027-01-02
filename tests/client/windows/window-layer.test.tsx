import { setTimeout as sleep } from 'node:timers/promises';
import { expect, onTestFinished, test, vi } from 'vitest';
import { closeWindow } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { startVirtualKeyboard } from '#source/client/windows/virtual-keyboard';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { openReactWindow, reactWindows } from '#tests/client/windows/react-windows';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const LAST_LIFT_IN_MILLISECONDS = 400;

test('lifts every window above the keyboard of a phone and puts it back', async () => {
  viewState.rootId = 'child';
  showScreenPage({ isSmallScreen: true });
  showAddress('/');
  serveWorker(ADMINISTRATOR_EMAIL);
  const visibleArea = Object.assign(new EventTarget(), { height: 320.4, offsetTop: 10 });
  vi.stubGlobal('visualViewport', visibleArea);
  onTestFinished(() => sleep(LAST_LIFT_IN_MILLISECONDS));
  startVirtualKeyboard();
  for (const shown of reactWindows) {
    const element = await openReactWindow(shown);
    Object.assign(visibleArea, { height: 320.4, offsetTop: 10 });
    visibleArea.dispatchEvent(new Event('resize'));
    expect(element).toHaveClass('keyboard-open');
    expect(element.style.getPropertyValue('--visual-height')).toBe('320px');
    Object.assign(visibleArea, { height: innerHeight, offsetTop: 0 });
    visibleArea.dispatchEvent(new Event('resize'));
    expect(element).not.toHaveClass('keyboard-open');
    expect(element.style.getPropertyValue('--visual-height')).toBe('');
    await settled(() => closeWindow(shown.name));
  }
});

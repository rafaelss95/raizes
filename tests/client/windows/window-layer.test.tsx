import { screen } from '@testing-library/react';
import { setTimeout as sleep } from 'node:timers/promises';
import { expect, onTestFinished, test, vi } from 'vitest';
import { closeWindow, showWindow, watchWindows, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { noop } from '#source/client/design-system/noop';
import { setFamily } from '#source/client/family/family-store';
import { PageWindow } from '#source/client/features/common/page-window';
import { startPeople } from '#source/client/people/people-window';
import { pageCopy } from '#source/client/texts/page-texts';
import { registerScreen } from '#source/client/windows/register-screen';
import { startStartPicker } from '#source/client/windows/start-picker';
import { startVirtualKeyboard } from '#source/client/windows/virtual-keyboard';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { openReactWindow, reactWindows } from '#tests/client/windows/react-windows';
import { settled, settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const CONTENT_ID = 'content';
const LAST_LIFT_IN_MILLISECONDS = 400;

function windowOrders(): ReadonlyArray<string> {
  return [pageCopy.people, pageCopy.viewAs].map((name) =>
    screen.getByRole('dialog', { hidden: true, name }).style.getPropertyValue('--window-order'),
  );
}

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

test('keeps on top the window that opened last', async () => {
  viewState.rootId = 'child';
  showScreenPage();
  setFamily(sceneFamily);
  watchWindows(noop);
  await settled(startPeople);
  await settled(startStartPicker);
  await settled(() => showWindow(WindowName.PEOPLE, ''));
  await settled(() => showWindow(WindowName.VIEW_AS, ''));
  expect(windowOrders()).toStrictEqual(['0', '1']);
  await settled(() => closeWindow(WindowName.PEOPLE));
  await settled(() => showWindow(WindowName.PEOPLE, ''));
  expect(windowOrders()).toStrictEqual(['1', '0']);
  await settled(() => closeWindow(WindowName.VIEW_AS));
  await settled(() => closeWindow(WindowName.PEOPLE));
});

test('leaves without drawing again or marking everything inside', async () => {
  showScreenPage();
  const drawn = vi.fn<() => void>();
  registerScreen({
    name: WindowName.PEOPLE,
    screen: () => {
      drawn();
      return (
        <PageWindow title={pageCopy.people}>
          <p data-part={CONTENT_ID} />
        </PageWindow>
      );
    },
  });
  await settled(() => showWindow(WindowName.PEOPLE, ''));
  drawn.mockClear();
  const popup = screen.getByRole('dialog', { name: pageCopy.people });
  settledAtOnce(() => closeWindow(WindowName.PEOPLE));
  expect(popup).toContainElement(screen.getByTestId(CONTENT_ID));
  expect(popup).toHaveAttribute('data-leaving');
  expect(popup).not.toHaveAttribute('inert');
  expect(drawn).not.toHaveBeenCalled();
});

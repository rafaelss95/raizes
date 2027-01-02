import { fireEvent, screen, waitFor } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, expect, test, vi } from 'vitest';
import type { ReactWindow } from '#tests/client/windows/react-windows';
import {
  closeWindow,
  openedWindow,
  openWindows,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { commonTexts } from '#source/client/texts/common-texts';
import { registerScene, registerScreen, takePlaceOf } from '#source/client/windows/register-screen';
import { isScrollLocked } from '#source/client/windows/scroll-lock';
import { startVirtualKeyboard } from '#source/client/windows/virtual-keyboard';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { reactWindows } from '#tests/client/windows/react-windows';
import { answered, settled, showScreenPage } from '#tests/client/windows/screen-page';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const CLIENT_FOLDER = join(import.meta.dirname, '../../../source/client');
const LEAST_TEXT_LENGTH = 30;
const REGISTRATION = 'registerScreen({';

async function open({ family, name, start, value }: ReactWindow): Promise<HTMLElement> {
  setFamily(family);
  await settled(start);
  await answered(() => showWindow(name, value));
  return screen.getByRole('dialog');
}

function focusedElement(): HTMLElement | null {
  const { activeElement } = document;
  return activeElement instanceof HTMLElement ? activeElement : null;
}

beforeEach(() => {
  viewState.rootId = 'child';
  showScreenPage();
  showAddress('/');
  serveWorker(ADMINISTRATOR_EMAIL);
});

test('covers every window that React draws', () => {
  const files = readdirSync(CLIENT_FOLDER, { encoding: 'utf8', recursive: true }).filter((file) =>
    file.endsWith('.ts'),
  );
  const registrationCount = files.flatMap((file) =>
    readFileSync(join(CLIENT_FOLDER, file), 'utf8').split(REGISTRATION).slice(1),
  ).length;
  const definitionCount = 1;
  expect(registrationCount - definitionCount).toBe(reactWindows.length);
});

test.each(reactWindows)(
  'opens the $name window with a name and something to read',
  async (shown) => {
    const element = await open(shown);
    expect(element).toHaveAccessibleName();
    await waitFor(() => expect(element).toContainElement(focusedElement()));
    expect(element.textContent.length).toBeGreaterThan(LEAST_TEXT_LENGTH);
    expect(isScrollLocked()).toBe(true);
    await settled(() => closeWindow(shown.name));
    expect(isScrollLocked()).toBe(false);
  },
);

test.each([
  {
    close: (): void => screen.getByRole('button', { name: commonTexts.close }).click(),
    way: 'its button',
  },
  {
    close: (): void => {
      fireEvent.keyDown(document.body, { key: 'Escape' });
    },
    way: 'Escape',
  },
  { close: (): void => screen.getByRole('dialog').click(), way: 'a press outside' },
])('closes every window with $way', async ({ close }) => {
  for (const shown of reactWindows) {
    await open(shown);
    await settled(close);
    expect(openWindows().has(shown.name)).toBe(false);
  }
});

test('keeps a window open when another part answered Escape', async () => {
  for (const shown of reactWindows) {
    await open(shown);
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' });
    event.preventDefault();
    await settled(() => {
      document.body.dispatchEvent(event);
    });
    expect(openWindows().has(shown.name)).toBe(true);
    await settled(() => closeWindow(shown.name));
  }
});

test('gives the place of a window to another one', async () => {
  for (const shown of reactWindows) {
    await open(shown);
    await settled(() => takePlaceOf(WindowName.PEOPLE, shown.name));
    expect(openWindows().has(shown.name)).toBe(false);
  }
});

test('lifts every window above the keyboard of a phone and puts it back', async () => {
  showScreenPage({ isSmallScreen: true });
  const visibleArea = Object.assign(new EventTarget(), { height: 320.4, offsetTop: 10 });
  vi.stubGlobal('visualViewport', visibleArea);
  startVirtualKeyboard();
  for (const shown of reactWindows) {
    const element = await open(shown);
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

test('writes in the address the value that a window really shows', async () => {
  await settled(() =>
    registerScreen({ name: WindowName.TOUR, screen: () => null, shownValue: () => 'north' }),
  );
  await settled(() => showWindow(WindowName.TOUR, 'lost'));
  expect(openWindows().get(WindowName.TOUR)).toBe('north');
  await settled(() => closeWindow(WindowName.TOUR));
});

test('lets the page scroll under a scene', async () => {
  const close = vi.fn<() => void>();
  await settled(() =>
    registerScene({
      close,
      name: WindowName.OPENING,
      open: (value) => openedWindow(WindowName.OPENING, value),
      screen: () => null,
    }),
  );
  await settled(() => showWindow(WindowName.OPENING, ''));
  expect(openWindows().has(WindowName.OPENING)).toBe(true);
  expect(isScrollLocked()).toBe(false);
  closeWindow(WindowName.OPENING);
  expect(close).toHaveBeenCalledOnce();
});

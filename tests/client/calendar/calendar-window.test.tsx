import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { CalendarDevice } from '#source/client/calendar/calendar-device';
import { startCalendar } from '#source/client/calendar/calendar-window';
import { noop } from '#source/client/design-system/noop';
import { setFamily } from '#source/client/family/family-store';
import {
  calendarDeviceTexts,
  calendarSteps,
  calendarTexts,
} from '#source/client/texts/calendar-texts';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  answered,
  settled,
  settledAtOnce,
  showScreenPage,
} from '#tests/client/windows/screen-page';
import { buttonNamed, pressAndWait, windowText } from '#tests/client/windows/served-screen';
import { sceneFamily } from '#tests/support/scene-family';

const PATH = '/calendar.ics?token=secret';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16)';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)';
const request = vi.fn<typeof fetch>();
const showToast = vi.fn<(text: string) => void>();
const writeText = vi.fn<(text: string) => Promise<void>>();

function links(): ReadonlyArray<HTMLElement> {
  return screen.queryAllByRole('link');
}

function memories(): HTMLElement {
  return screen.getByRole('switch', { name: new RegExp(`^${calendarTexts.memories}`, 'u') });
}

async function openCalendar(userAgent: string, share?: Navigator['share']): Promise<void> {
  vi.stubGlobal('navigator', {
    clipboard: { writeText },
    maxTouchPoints: 5,
    userAgent,
    ...(share != null && { share }),
  });
  await answered(() => pageAction('openCalendar')());
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  setFamily(sceneFamily);
  request
    .mockReset()
    .mockImplementation((_path, options) =>
      Promise.resolve(
        Response.json({ hasMemories: options?.body === '{"hasMemories":true}', path: PATH }),
      ),
    );
  showToast.mockClear();
  writeText.mockReset().mockResolvedValue();
  vi.stubGlobal('fetch', request);
  registerPageActions({ showToast });
  await settled(startCalendar);
});

afterEach(() => answered(() => closeWindow(WindowName.CALENDAR)));

test('opens the calendar of the phone with one touch', async () => {
  await openCalendar(IPHONE);
  expect(links()).toHaveLength(1);
  expect(links().at(0)).toHaveAttribute('href', `webcal://${new URL(location.origin).host}${PATH}`);
});

test('sends an Android phone to the computer, without the secret link', async () => {
  const share = vi.fn<Navigator['share']>(() => Promise.resolve());
  await openCalendar(ANDROID, share);
  expect(links()).toHaveLength(0);
  await pressAndWait(calendarTexts.computerLink);
  expect(share).toHaveBeenCalledExactlyOnceWith({
    title: calendarTexts.title,
    url: `${location.origin}/?calendar`,
  });
});

test('copies the address of the page when the phone cannot share it', async () => {
  await openCalendar(ANDROID);
  await pressAndWait(calendarTexts.computerLink);
  expect(writeText).toHaveBeenCalledExactlyOnceWith(`${location.origin}/?calendar`);
});

test('copies the address of the page when the phone refuses to share it', async () => {
  await openCalendar(ANDROID, () => Promise.reject(new TypeError('The share was refused.')));
  await pressAndWait(calendarTexts.computerLink);
  expect(writeText).toHaveBeenCalledExactlyOnceWith(`${location.origin}/?calendar`);
});

test('copies nothing when the person gives up sharing', async () => {
  await openCalendar(ANDROID, () =>
    Promise.reject(new DOMException('The person gave up.', 'AbortError')),
  );
  await pressAndWait(calendarTexts.computerLink);
  expect(writeText).not.toHaveBeenCalled();
});

test('offers the calendars of the computer and the link', async () => {
  await openCalendar(IPHONE);
  await pressAndWait(calendarDeviceTexts[CalendarDevice.COMPUTER]);
  const [google, outlook, mac] = links().map((link) => link.getAttribute('href'));
  expect(new URL(String(google)).searchParams.get('cid')).toBe(
    `webcal://${new URL(location.origin).host}${PATH}`,
  );
  expect(new URL(String(outlook)).searchParams.get('url')).toBe(`${location.origin}${PATH}`);
  expect(mac).toBe(`webcal://${new URL(location.origin).host}${PATH}`);
  expect(links().map((link) => link.getAttribute('target'))).toStrictEqual([
    '_blank',
    '_blank',
    null,
  ]);
  expect(windowText()).toContain(calendarSteps[CalendarDevice.COMPUTER].join(''));
  await pressAndWait(calendarTexts.copy);
  expect(writeText).toHaveBeenCalledExactlyOnceWith(`${location.origin}${PATH}`);
});

test('keeps the choice about who died, and takes it back when it fails', async () => {
  await openCalendar(IPHONE);
  expect(memories()).not.toBeChecked();
  settledAtOnce(() => memories().click());
  expect(memories()).toBeDisabled();
  expect(memories()).toBeChecked();
  await answered(noop);
  expect(memories()).toBeEnabled();
  expect(memories()).toBeChecked();
  expect(showToast).toHaveBeenLastCalledWith(calendarTexts.memoriesOn);
  request.mockRejectedValue(new TypeError('The network is down.'));
  await answered(() => memories().click());
  expect(memories()).toBeChecked();
  expect(memories()).toBeEnabled();
});

test('says that the link did not come, and tries again', async () => {
  request.mockRejectedValueOnce(new TypeError('The network is down.'));
  vi.stubGlobal('navigator', { maxTouchPoints: 5, userAgent: IPHONE });
  settledAtOnce(() => pageAction('openCalendar')());
  expect(windowText()).toContain(calendarTexts.loading);
  await answered(noop);
  expect(buttonNamed(loadingTexts.tryAgain)).toBeVisible();
  expect(memories()).toBeDisabled();
  await pressAndWait(loadingTexts.tryAgain);
  expect(memories()).toBeEnabled();
});

test('gives a guest no calendar', async () => {
  setFamily({ ...sceneFamily, isGuest: true });
  await openCalendar(IPHONE);
  expect(openWindows().has(WindowName.CALENDAR)).toBe(false);
  expect(request).not.toHaveBeenCalled();
});

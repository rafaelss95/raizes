import { expect, test, vi } from 'vitest';
import type { WholePage } from '#tests/client/app/fakes/whole-page';
import { pageAction } from '#source/client/app/page-actions';
import { CalendarDevice } from '#source/client/calendar/calendar-device';
import { calendarSteps, calendarTexts } from '#source/client/texts/calendar-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { sceneFamily } from '#tests/support/scene-family';

const PATH = '/calendar.ics?token=secret';
const SITE = 'http://localhost';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16)';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)';

async function openCalendar(userAgent: string, share?: Navigator['share']): Promise<WholePage> {
  const page = openWholePage();
  vi.stubGlobal('location', new URL(SITE));
  vi.stubGlobal('navigator', {
    clipboard: { writeText: page.copyText },
    maxTouchPoints: 5,
    userAgent,
    ...(share != null && { share }),
  });
  page.request.mockImplementation((_path, options) =>
    Promise.resolve(
      Response.json({ hasMemories: options?.body === '{"hasMemories":true}', path: PATH }),
    ),
  );
  controlOf('dates-calendar').fire('click');
  await vi.waitFor(() => {
    expect(controlOf('calendar-memories').disabled).toBe(false);
  });
  return page;
}

async function chooseMemories(isOn: boolean): Promise<void> {
  const choice = controlOf('calendar-memories');
  Object.assign(choice, { checked: isOn });
  choice.fire('change');
  expect(choice.disabled).toBe(true);
  await vi.waitFor(() => {
    expect(choice.disabled).toBe(false);
  });
}

function hasMemories(): unknown {
  return Reflect.get(controlOf('calendar-memories'), 'checked');
}

function linkAddresses(): ReadonlyArray<string | null> {
  return controlsLike({ inside: 'calendar-body', role: 'link' }).map((link) =>
    link.getAttribute('href'),
  );
}

test('opens the calendar of the phone with one touch', async () => {
  await openCalendar(IPHONE);
  expect(controlOf('calendar-modal').hidden).toBe(false);
  expect(linkAddresses()).toStrictEqual([`webcal://localhost${PATH}`]);
});

test('sends an Android phone to the computer, without the secret link', async () => {
  const share = vi.fn<Navigator['share']>(() => Promise.resolve());
  await openCalendar(ANDROID, share);
  expect(linkAddresses()).toStrictEqual([]);
  controlLike({ data: { calendarSend: anyValue } }).fire('click');
  expect(share).toHaveBeenCalledExactlyOnceWith({
    title: calendarTexts.title,
    url: `${SITE}/?calendar`,
  });
});

test('copies the address of the page when the phone cannot share it', async () => {
  const { copyText } = await openCalendar(ANDROID);
  controlLike({ data: { calendarSend: anyValue } }).fire('click');
  expect(copyText).toHaveBeenCalledExactlyOnceWith(`${SITE}/?calendar`);
  const refused = await openCalendar(ANDROID, () =>
    Promise.reject(new TypeError('The share was refused.')),
  );
  controlLike({ data: { calendarSend: anyValue } }).fire('click');
  await vi.waitFor(() => {
    expect(refused.copyText).toHaveBeenCalledExactlyOnceWith(`${SITE}/?calendar`);
  });
});

test('offers the calendars of the computer and the link', async () => {
  const { copyText } = await openCalendar(IPHONE);
  controlLike({ data: { calendarDevice: CalendarDevice.COMPUTER } }).fire('click');
  const [google, outlook, mac] = linkAddresses();
  expect(new URL(String(google)).searchParams.get('cid')).toBe(`webcal://localhost${PATH}`);
  expect(new URL(String(outlook)).searchParams.get('url')).toBe(`${SITE}${PATH}`);
  expect(mac).toBe(`webcal://localhost${PATH}`);
  expect(controlOf('calendar-body').textContent).toContain(
    calendarSteps[CalendarDevice.COMPUTER].join(''),
  );
  controlLike({ data: { calendarCopy: anyValue } }).fire('click');
  expect(copyText).toHaveBeenCalledExactlyOnceWith(`${SITE}${PATH}`);
});

test('keeps the choice about who died, and takes it back when it fails', async () => {
  const { request } = await openCalendar(IPHONE);
  expect(hasMemories()).toBe(false);
  await chooseMemories(true);
  expect(hasMemories()).toBe(true);
  request.mockRejectedValue(new TypeError('The network is down.'));
  await chooseMemories(false);
  expect(hasMemories()).toBe(true);
});

test('says that the link did not come, and tries again', async () => {
  const page = openWholePage();
  page.request.mockRejectedValue(new TypeError('The network is down.'));
  controlOf('dates-calendar').fire('click');
  expect(controlOf('calendar-body').textContent).toContain(calendarTexts.loading);
  await vi.waitFor(() => {
    expect(controlsLike({ data: { calendarRetry: anyValue } })).toHaveLength(1);
  });
  expect(controlOf('calendar-memories').disabled).toBe(true);
  page.request.mockResolvedValue(Response.json({ hasMemories: false, path: PATH }));
  controlLike({ data: { calendarRetry: anyValue } }).fire('click');
  await vi.waitFor(() => {
    expect(controlOf('calendar-memories').disabled).toBe(false);
  });
});

test('gives a guest no calendar', () => {
  const { request } = openWholePage({ family: { ...sceneFamily, isGuest: true } });
  request.mockClear();
  pageAction('openCalendar')();
  expect(controlOf('calendar-modal').hidden).toBe(true);
  expect(request).not.toHaveBeenCalled();
});

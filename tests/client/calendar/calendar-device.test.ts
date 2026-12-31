import { expect, test } from 'vitest';
import { calendarDevice, CalendarDevice } from '#source/client/calendar/calendar-device';

const TOUCH_COUNT = 5;

test('knows the phone, the tablet and the computer', () => {
  const signs = [
    ['Mozilla/5.0 (Linux; Android 16) Chrome/140', TOUCH_COUNT],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', TOUCH_COUNT],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', TOUCH_COUNT],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', TOUCH_COUNT],
  ] as const;
  expect(
    signs.map(([userAgent, maxTouchPoints]) => calendarDevice({ maxTouchPoints, userAgent })),
  ).toStrictEqual([
    CalendarDevice.ANDROID,
    CalendarDevice.IPHONE,
    CalendarDevice.IPHONE,
    CalendarDevice.COMPUTER,
    CalendarDevice.COMPUTER,
  ]);
});

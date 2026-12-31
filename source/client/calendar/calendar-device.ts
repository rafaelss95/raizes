export enum CalendarDevice {
  ANDROID = 'android',
  COMPUTER = 'computer',
  IPHONE = 'iphone',
}

const ANDROID_PATTERN = /Android/u;
const APPLE_PHONE_PATTERN = /iPad|iPhone|iPod/u;
const APPLE_COMPUTER_PATTERN = /Macintosh/u;

export function calendarDevice({ maxTouchPoints, userAgent }: DeviceSigns): CalendarDevice {
  if (ANDROID_PATTERN.test(userAgent)) {
    return CalendarDevice.ANDROID;
  }
  const isTablet = APPLE_COMPUTER_PATTERN.test(userAgent) && maxTouchPoints > 1;
  return isTablet || APPLE_PHONE_PATTERN.test(userAgent)
    ? CalendarDevice.IPHONE
    : CalendarDevice.COMPUTER;
}

export type DeviceSigns = { maxTouchPoints: number; userAgent: string };

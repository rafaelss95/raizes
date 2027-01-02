import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { dayKey } from '#source/client/controls/day-key';
import { changeMenu } from '#source/client/controls/menu-state';
import { brazilianDay } from '#source/client/family-dates/brazilian-day';
import { todayCount } from '#source/client/family-dates/family-dates';
import { DatesScreen } from '#source/client/features/family-dates/dates-screen';
import { todayCountText } from '#source/client/texts/birthdays-texts';
import { registerScreen } from '#source/client/windows/register-screen';

export function startDates(): void {
  registerScreen({ name: WindowName.DATES, screen: DatesScreen });
  registerPageActions({ openDates: () => showWindow(WindowName.DATES, '') });
  announceToday(new Date());
}

function announceToday(now: Date): void {
  const count = todayCount(brazilianDay(now));
  if (count === 0) {
    return;
  }
  changeMenu({
    hasNews: storedText(StorageKey.MENU) !== dayKey(now),
    todayNote: todayCountText(count),
  });
}

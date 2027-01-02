import type { Anniversary } from '#source/client/birthdays/upcoming-birthdays';
import { monthsAndDaysUntil, startOfDay } from '#source/client/birthdays/upcoming-birthdays';
import { birthdaysCopy, timeUntilTexts } from '#source/client/texts/birthdays-texts';

export function timeUntilDate(
  { date, remainingDayCount }: Anniversary,
  now: Date,
): ReadonlyArray<string> {
  if (remainingDayCount === 1) {
    return [birthdaysCopy.tomorrow];
  }
  const { dayCount, monthCount } = monthsAndDaysUntil(startOfDay(now), date);
  return timeUntilTexts(monthCount, dayCount);
}

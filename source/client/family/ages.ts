import type { FactDate } from '#source/client/family/fact-dates';

const MONTH_WEIGHT = 100;

export function ageBetween(birth: FactDate | null, death: FactDate): number | null {
  if (birth == null || !isOrderKnown(birth, death)) {
    return null;
  }
  const hasPassedBirthday = dayOfYear(death) >= dayOfYear(birth);
  return death.year - birth.year - (hasPassedBirthday ? 0 : 1);
}

function dayOfYear({ day, month }: FactDate): number {
  return month * MONTH_WEIGHT + day;
}

function isOrderKnown(one: FactDate, other: FactDate): boolean {
  const hasDays = one.day > 0 && other.day > 0;
  return hasDays || (one.month > 0 && other.month > 0 && one.month !== other.month);
}

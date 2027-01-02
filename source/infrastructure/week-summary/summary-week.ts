import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';

const DAYS_IN_WEEK = 7;
const SUMMARY_HOUR = 12;

export function isByEnd({ end }: SummaryWeek, moment: string): boolean {
  const instant = instantOrNull(moment);
  return instant != null && instant <= end;
}

export function isInWeek(
  week: SummaryWeek,
  firstMoment: string,
  lastMoment = firstMoment,
): boolean {
  const last = instantOrNull(lastMoment);
  return isByEnd(week, firstMoment) && last != null && last > week.start;
}

export function summaryWeek(now: Date): SummaryWeek {
  const end = new Date(now);
  end.setUTCHours(SUMMARY_HOUR, 0, 0, 0);
  end.setUTCDate(end.getUTCDate() - end.getUTCDay());
  if (end > now) {
    end.setUTCDate(end.getUTCDate() - DAYS_IN_WEEK);
  }
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - DAYS_IN_WEEK);
  return { end, start };
}

export type SummaryWeek = { end: Date; start: Date };

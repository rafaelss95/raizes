import type { WrittenDate, WrittenMoment } from '#source/client/family/written-moment';
import { dayText, MomentLimit } from '#source/client/family/written-moment';
import { monthNames } from '#source/client/texts/month-names';

export function momentText({ end, limit, start }: WrittenMoment): string {
  switch (limit) {
    case MomentLimit.AFTER:
      return `depois de ${dateText(start)}`;
    case MomentLimit.AROUND:
      return `por volta de ${dateText(start)}`;
    case MomentLimit.BEFORE:
      return `antes de ${dateText(end)}`;
    case MomentLimit.BETWEEN:
      return `entre ${dateText(start)} e ${dateText(end)}`;
    case MomentLimit.EXACT:
      return dateText(start);
  }
}

export function yearText({ end, limit, start }: WrittenMoment): string {
  switch (limit) {
    case MomentLimit.AFTER:
      return `após ${String(start.year)}`;
    case MomentLimit.AROUND:
      return `~${String(start.year)}`;
    case MomentLimit.BEFORE:
      return `até ${String(end.year)}`;
    case MomentLimit.BETWEEN:
      return start.year === end.year
        ? String(start.year)
        : `${String(start.year)} a ${String(end.year)}`;
    case MomentLimit.EXACT:
      return String(start.year);
  }
}

function dateText({ day, month, year }: WrittenDate): string {
  const name = monthNames[month - 1];
  if (day > 0) {
    return dayText({ day, month, year });
  }
  return name == null ? String(year) : `${name} de ${String(year)}`;
}

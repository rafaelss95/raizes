import type { WrittenMoment } from '#source/client/family/written-moment';
import { momentIn, MomentLimit } from '#source/client/family/written-moment';
import { cardCopy } from '#source/client/texts/card-texts';

const MONTH_START_PATTERN = /^\D+\/\d{4}/u;
const PLACE_PATTERN = /([^,;()\d]+\/[A-Z]{2})\b/u;

export function placeIn(text: string): string {
  const [, place = ''] = PLACE_PATTERN.exec(text.replace(MONTH_START_PATTERN, '')) ?? [];
  return place.trim();
}

export function readFactDate(text = '', card = ''): FactDate | null {
  const date = dateOf(momentIn(text)) ?? dateOf(momentIn(card.replace(cardCopy.birthPrefix, '')));
  return date == null ? null : { ...date, place: placeIn(text) };
}

function dateOf(moment: WrittenMoment | null): MomentDate | null {
  if (moment == null) {
    return null;
  }
  const { end, limit, start } = moment;
  const { day, month, year } = start;
  switch (limit) {
    case MomentLimit.AFTER:
      return null;
    case MomentLimit.AROUND:
      return { day: 0, isApproximate: true, month: 0, year };
    case MomentLimit.BEFORE:
      return null;
    case MomentLimit.BETWEEN:
      return year === end.year
        ? { day: 0, isApproximate: false, month: month === end.month ? month : 0, year }
        : null;
    case MomentLimit.EXACT:
      return { day, isApproximate: false, month, year };
  }
}

export type FactDate = {
  day: number;
  isApproximate: boolean;
  month: number;
  place: string;
  year: number;
};

type MomentDate = Omit<FactDate, 'place'>;

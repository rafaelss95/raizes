import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';

const DAY_IN_MILLISECONDS = 86_400_000;
const HOUR_IN_MILLISECONDS = 3_600_000;
const LAST_RELATIVE_DAY_COUNT = 7;
const MINUTE_IN_MILLISECONDS = 60_000;
const SITE_LANGUAGE = 'pt-BR';
const relativeTime = new Intl.RelativeTimeFormat(SITE_LANGUAGE, {
  numeric: 'auto',
  style: 'short',
});

export function fullMomentText(text: string): string | null {
  const moment = instantOrNull(text);
  return moment == null
    ? null
    : moment.toLocaleString(SITE_LANGUAGE, { dateStyle: 'short', timeStyle: 'short' });
}

export function shortMomentText(text: string, now: Date): string | null {
  const moment = instantOrNull(text);
  if (moment == null) {
    return null;
  }
  const elapsed = Math.max(0, now.getTime() - moment.getTime());
  if (elapsed < MINUTE_IN_MILLISECONDS) {
    return 'agora';
  } else if (elapsed < HOUR_IN_MILLISECONDS) {
    return relativeTime.format(-Math.floor(elapsed / MINUTE_IN_MILLISECONDS), 'minute');
  } else if (elapsed < DAY_IN_MILLISECONDS) {
    return relativeTime.format(-Math.floor(elapsed / HOUR_IN_MILLISECONDS), 'hour');
  }
  const dayCount = Math.floor(elapsed / DAY_IN_MILLISECONDS);
  return dayCount <= LAST_RELATIVE_DAY_COUNT
    ? relativeTime.format(-dayCount, 'day')
    : moment.toLocaleDateString(SITE_LANGUAGE);
}

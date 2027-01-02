import { numberFrom } from '@rafaelss95/toolkit/parsed-number';

const DAY_SEPARATOR = '-';
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
});

export function brazilianDay(moment: Date): Date {
  const [year = 0, month = 0, day = 0] = dayFormat
    .format(moment)
    .split(DAY_SEPARATOR)
    .map((part) => numberFrom(part));
  return new Date(year, month - 1, day);
}

export function brazilianDayKey(moment: Date): string {
  return dayFormat.format(moment);
}

export function brazilianToday(): Date {
  return brazilianDay(new Date());
}

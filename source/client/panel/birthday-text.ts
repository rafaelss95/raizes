import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { panelCopy } from '#source/client/texts/panel-texts';

const BIRTH_YEAR_PATTERN = /\d{2}\/\d{2}\/(?<year>\d{4})/u;

export function birthdayText({ shortBirth }: Person): string {
  const year = BIRTH_YEAR_PATTERN.exec(shortBirth)?.groups?.year;
  return year == null
    ? panelCopy.birthdayToday
    : panelCopy.ageToday(new Date().getFullYear() - numberFrom(year));
}

import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { NewAccess } from '#source/client/access/access-client';
import { elementOf } from '#source/client/page/dom';
import {
  AccessProfile,
  givenProfileOrNull,
  isGuestProfile,
} from '#source/infrastructure/access-profile';

export const PERSON_SELECT = 'access-person';

export function chosenAccess(): NewAccess {
  const { value } = elementOf('access-profile', HTMLSelectElement);
  const profile = givenProfileOrNull(value) ?? AccessProfile.FAMILY;
  const isGuest = isGuestProfile(profile);
  return {
    dayCount: isGuest ? numberFrom(elementOf('access-term', HTMLSelectElement).value) : null,
    personId: isGuest ? null : chosenPersonId(elementOf(PERSON_SELECT, HTMLSelectElement)),
    profile,
  };
}

export function chosenPersonId({ value }: HTMLSelectElement): string | null {
  return value.length === 0 ? null : value;
}

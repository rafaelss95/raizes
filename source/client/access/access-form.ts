import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { NewAccess } from '#source/client/access/access-client';
import { elementOf } from '#source/client/page/dom';
import { AccessKind, isGuestKind } from '#source/infrastructure/access-kind';

export const PERSON_SELECT = 'access-person';

export function chosenAccess(): NewAccess {
  const { value: kind } = elementOf('access-kind', HTMLSelectElement);
  const isGuest = isGuestKind(kind);
  return {
    dayCount: isGuest ? numberFrom(elementOf('access-term', HTMLSelectElement).value) : null,
    kind: isGuest ? AccessKind.GUEST : AccessKind.FAMILY,
    personId: isGuest ? null : chosenPersonId(elementOf(PERSON_SELECT, HTMLSelectElement)),
  };
}

export function chosenPersonId({ value }: HTMLSelectElement): string | null {
  return value.length === 0 ? null : value;
}

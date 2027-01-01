import { family } from '#source/client/family/family-store';
import { hasReadMark, isRead, markListRead } from '#source/client/notifications/notification-store';

const KNOWN_PREFIX = 'known-';

export async function keepFirstVisit(): Promise<void> {
  if (!hasReadMark(KNOWN_PREFIX)) {
    await markListRead(family().people.map(({ id }) => knownMark(id)));
  }
}

export function knownMark(personId: string): string {
  return `${KNOWN_PREFIX}${personId}`;
}

export function newcomerIds(): ReadonlySet<string> {
  const people = hasReadMark(KNOWN_PREFIX) ? family().people : [];
  return new Set(people.flatMap(({ id }) => (isRead(knownMark(id)) ? [] : [id])));
}

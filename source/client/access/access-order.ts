import type { AccessEmail } from '#source/client/access/access-client';
import { nameOf } from '#source/client/access/access-markup';

export function emailsById(emails: ReadonlyArray<AccessEmail>): Map<string, AccessEmail> {
  return new Map(emails.map((entry) => [entry.id, entry]));
}

export function sortedEmails(emails: ReadonlyMap<string, AccessEmail>): ReadonlyArray<AccessEmail> {
  return [...emails.values()].toSorted(
    (one, other) =>
      Number(other.isOwner) - Number(one.isOwner) ||
      Number(other.isAdministrator) - Number(one.isAdministrator) ||
      Number(other.isOnline) - Number(one.isOnline) ||
      nameOf(one).localeCompare(nameOf(other), 'pt-BR'),
  );
}

export function takenPersonIds(emails: ReadonlyMap<string, AccessEmail>): ReadonlySet<string> {
  return new Set(
    [...emails.values()].flatMap(({ isOwner, personId }) =>
      isOwner && personId != null ? [personId] : [],
    ),
  );
}

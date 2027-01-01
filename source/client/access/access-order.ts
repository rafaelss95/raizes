import type { AccessEmail } from '#source/client/access/access-client';
import type { ReservedReaders } from '#source/client/scenes/documents/reserved-readers';
import type { Profiles } from '#source/infrastructure/profile-permissions';
import { nameOf } from '#source/client/access/access-markup';
import { AccessProfile, isOwnerProfile } from '#source/infrastructure/access-profile';

const firstProfiles = [AccessProfile.OWNER, AccessProfile.ADMINISTRATOR];

export function emailsById(emails: ReadonlyArray<AccessEmail>): Map<string, AccessEmail> {
  return new Map(emails.map((entry) => [entry.id, entry]));
}

export function readersFrom(
  emails: ReadonlyArray<AccessEmail>,
  { administrator, family }: Profiles,
): ReservedReaders {
  return {
    administratorIds: emails.flatMap(({ personId, profile }) =>
      profile === AccessProfile.ADMINISTRATOR && personId != null ? [personId] : [],
    ),
    administratorReach: administrator.reservedReach,
    familyReach: family.reservedReach,
  };
}

export function sortedEmails(emails: ReadonlyMap<string, AccessEmail>): ReadonlyArray<AccessEmail> {
  return [...emails.values()].toSorted(
    (one, other) =>
      placeOf(one) - placeOf(other) ||
      Number(other.isOnline) - Number(one.isOnline) ||
      nameOf(one).localeCompare(nameOf(other), 'pt-BR'),
  );
}

export function takenPersonIds(emails: ReadonlyMap<string, AccessEmail>): ReadonlySet<string> {
  return new Set(
    [...emails.values()].flatMap(({ personId, profile }) =>
      isOwnerProfile(profile) && personId != null ? [personId] : [],
    ),
  );
}

function placeOf({ profile }: AccessEmail): number {
  const place = firstProfiles.indexOf(profile);
  return place === -1 ? firstProfiles.length : place;
}

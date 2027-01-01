import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { isRecord, parsedJson, textsOf, valueAt } from '#source/infrastructure/json-values';

export enum AccessProfile {
  ADMINISTRATOR = 'administrator',
  FAMILY = 'family',
  GUEST = 'guest',
  OWNER = 'owner',
}

const DAY_IN_MILLISECONDS = 86_400_000;
const MAXIMUM_DAY_COUNT = 7;
const accessProfiles = Object.values(AccessProfile);
export const givenProfiles = [
  AccessProfile.FAMILY,
  AccessProfile.ADMINISTRATOR,
  AccessProfile.GUEST,
] as const;

export function accessProfileOrNull(value: unknown): AccessProfile | null {
  return accessProfiles.find((profile) => profile === value) ?? null;
}

export function isAdministratorProfile(profile: AccessProfile | null): boolean {
  return profile === AccessProfile.ADMINISTRATOR;
}

export function isGuestProfile(profile: AccessProfile | null): boolean {
  return profile === AccessProfile.GUEST;
}

export function isOwnerProfile(profile: AccessProfile): boolean {
  return profile === AccessProfile.OWNER;
}

export function chosenBranches(text: string | null): ReadonlyArray<string> {
  return isAdministratorProfile(storedAccess(text).profile)
    ? textsOf(valueAt(parsedJson(text), 'branches'))
    : [];
}

export function givenProfileOrNull(value: unknown): GivenProfile | null {
  return givenProfiles.find((profile) => profile === value) ?? null;
}

export function sentAccess(body: unknown): SentAccess | null {
  const profile = givenProfileOrNull(valueAt(body, 'profile'));
  const dayCount = valueAt(body, 'dayCount');
  if (profile == null) {
    return null;
  } else if (!isGuestProfile(profile)) {
    return { expiresAt: null, profile };
  }
  return isDayCount(dayCount)
    ? { expiresAt: new Date(Date.now() + dayCount * DAY_IN_MILLISECONDS).toISOString(), profile }
    : null;
}

export function storedAccess(text: string | null): StoredAccess {
  const entry = parsedJson(text);
  if (!isRecord(entry) || Array.isArray(entry)) {
    return { expiresAt: null, hasEnded: true, profile: AccessProfile.GUEST };
  }
  const profile = writtenProfile(entry);
  if (profile != null && !isGuestProfile(profile)) {
    return { expiresAt: null, hasEnded: false, profile };
  }
  const { expiresAt } = entry;
  const end = typeof expiresAt === 'string' ? instantOrNull(expiresAt) : null;
  return {
    expiresAt: end?.toISOString() ?? null,
    hasEnded: end == null ? expiresAt != null : end.getTime() <= Date.now(),
    profile: AccessProfile.GUEST,
  };
}

function isDayCount(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAXIMUM_DAY_COUNT
  );
}

function writtenProfile(entry: JsonRecord): GivenProfile | null {
  if ('profile' in entry) {
    return givenProfileOrNull(entry.profile);
  }
  return 'kind' in entry ? givenProfileOrNull(entry.kind) : AccessProfile.FAMILY;
}

type EndedAccess = { hasEnded: boolean };

export type GivenProfile = (typeof givenProfiles)[number];

export type SentAccess = { expiresAt: string | null; profile: GivenProfile };

export type StoredAccess = EndedAccess & SentAccess;

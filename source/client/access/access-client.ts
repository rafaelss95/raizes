import type { AccessChange } from '#source/infrastructure/access-log';
import type { GivenProfile } from '#source/infrastructure/access-profile';
import type {
  Permissions,
  ConfigurableProfile,
  Profiles,
} from '#source/infrastructure/profile-permissions';
import {
  currentPermissions,
  currentProfile,
  setAccessRole,
} from '#source/client/access/access-role';
import { callApi, jsonOptions, listAt, textOrNull } from '#source/client/app/api-client';
import { accessAnswerTexts } from '#source/client/texts/access-role-texts';
import { accessChangeOrNull } from '#source/infrastructure/access-log';
import { AccessProfile, accessProfileOrNull } from '#source/infrastructure/access-profile';
import { textsOf, valueAt } from '#source/infrastructure/json-values';
import {
  permissionsIn,
  permissionsOrNull,
  profilesFrom,
  startProfiles,
} from '#source/infrastructure/profile-permissions';
import { ACCESS_PATH, ACCESS_PROFILES_PATH } from '#source/infrastructure/wire-format';

const EMAILS_PATH = '/api/access-emails';
const VISITOR_WAIT_IN_MILLISECONDS = 4000;

export async function loadAccessEmails(): Promise<AccessList> {
  const { body, failure } = await callApi(EMAILS_PATH);
  if (failure != null) {
    return { changes: [], emails: [], failure, profiles: startProfiles };
  }
  const listed = valueAt(body, 'emails');
  return Array.isArray(listed)
    ? {
        changes: listAt(body, 'log').flatMap((change) => accessChangeOrNull(change) ?? []),
        emails: listed.flatMap((entry) => accessEmails(entry)),
        failure: null,
        profiles: profilesFrom(valueAt(body, 'profiles')),
      }
    : { changes: [], emails: [], failure: accessAnswerTexts.failure, profiles: startProfiles };
}

export async function loadVisitor(): Promise<Visitor> {
  const signal = AbortSignal.timeout(VISITOR_WAIT_IN_MILLISECONDS);
  const { body, isRefused } = await callApi(ACCESS_PATH, { signal });
  const seconds = isRefused ? 0 : valueAt(body, 'sessionSeconds');
  return {
    isAnswered: isRefused || body != null,
    isNew: valueAt(body, 'hasSeenTour') === false,
    linkedPersonId: textOrNull(valueAt(body, 'personId')),
    sessionSeconds: typeof seconds === 'number' ? seconds : null,
  };
}

export async function loadRole(): Promise<RoleAnswer> {
  const { body, failure } = await callApi(ACCESS_PATH);
  if (failure == null) {
    const profile = accessProfileOrNull(valueAt(body, 'profile')) ?? AccessProfile.FAMILY;
    setAccessRole({
      branches: textsOf(valueAt(body, 'branches')),
      isSoleAdministrator: valueAt(body, 'isSoleAdministrator') === true,
      permissions:
        permissionsOrNull(valueAt(body, 'permissions')) ?? permissionsIn(startProfiles, profile),
      profile,
    });
  }
  return { failure, permissions: currentPermissions(), profile: currentProfile() };
}

export async function allowEmail(email: string, access: NewAccess): Promise<AllowedAnswer> {
  const { body, failure } = await callApi(EMAILS_PATH, jsonOptions('POST', { email, ...access }));
  const [entry = null] = accessEmails(body);
  return { entry, failure: failure ?? (entry == null ? accessAnswerTexts.failure : null) };
}

export async function blockEmail(email: string): Promise<string | null> {
  const { failure } = await callApi(emailPath(email), { method: 'DELETE' });
  return failure;
}

export async function cancelCalendarLink(email: string): Promise<string | null> {
  const options = jsonOptions('PATCH', { hasCalendarLink: false });
  const { failure } = await callApi(emailPath(email), options);
  return failure;
}

export async function changeAccess(email: string, access: SentTerm): Promise<TermAnswer> {
  const { body, failure } = await callApi(emailPath(email), jsonOptions('PATCH', access));
  return { expiresAt: textOrNull(valueAt(body, 'expiresAt')), failure };
}

export async function changeBranches(
  email: string,
  branches: ReadonlyArray<string>,
): Promise<string | null> {
  const { failure } = await callApi(emailPath(email), jsonOptions('PATCH', { branches }));
  return failure;
}

export async function changeProfile(
  name: ConfigurableProfile,
  permissions: Permissions,
): Promise<string | null> {
  const { failure } = await callApi(
    `${ACCESS_PROFILES_PATH}/${name}`,
    jsonOptions('PUT', permissions),
  );
  return failure;
}

export async function linkPerson(email: string, personId: string | null): Promise<string | null> {
  const { failure } = await callApi(emailPath(email), jsonOptions('PATCH', { personId }));
  return failure;
}

function accessEmails(entry: unknown): ReadonlyArray<AccessEmail> {
  const email = textOrNull(valueAt(entry, 'email'));
  return email == null
    ? []
    : [
        {
          addedAt: textOrNull(valueAt(entry, 'addedAt')),
          addedBy: textOrNull(valueAt(entry, 'addedBy')),
          branches: textsOf(valueAt(entry, 'branches')),
          email,
          expiresAt: textOrNull(valueAt(entry, 'expiresAt')),
          hasCalendarLink: valueAt(entry, 'hasCalendarLink') === true,
          id: textOrNull(valueAt(entry, 'id')) ?? '',
          isOnline: valueAt(entry, 'isOnline') === true,
          lastSeenAt: textOrNull(valueAt(entry, 'lastSeenAt')),
          personId: textOrNull(valueAt(entry, 'personId')),
          profile: accessProfileOrNull(valueAt(entry, 'profile')) ?? AccessProfile.FAMILY,
          sessionEndsAt: textOrNull(valueAt(entry, 'sessionEndsAt')),
        },
      ];
}

function emailPath(email: string): string {
  return `${EMAILS_PATH}/${encodeURIComponent(email)}`;
}

export type AccessEmail = {
  addedAt: string | null;
  addedBy: string | null;
  branches: ReadonlyArray<string>;
  email: string;
  expiresAt: string | null;
  hasCalendarLink: boolean;
  id: string;
  isOnline: boolean;
  lastSeenAt: string | null;
  personId: string | null;
  profile: AccessProfile;
  sessionEndsAt: string | null;
};

type AccessList = {
  changes: ReadonlyArray<AccessChange>;
  emails: ReadonlyArray<AccessEmail>;
  failure: string | null;
  profiles: Profiles;
};

type AllowedAnswer = { entry: AccessEmail | null; failure: string | null };

type LinkedPerson = { personId: string | null };

export type NewAccess = LinkedPerson & SentTerm;

type RoleAnswer = { failure: string | null; permissions: Permissions; profile: AccessProfile };

export type SentTerm = { dayCount: number | null; profile: GivenProfile };

type TermAnswer = { expiresAt: string | null; failure: string | null };

export type Visitor = {
  isAnswered: boolean;
  isNew: boolean;
  linkedPersonId: string | null;
  sessionSeconds: number | null;
};

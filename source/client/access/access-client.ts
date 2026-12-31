import { setAdministratorRole } from '#source/client/access/admin-badge';
import { callApi, jsonOptions, textOrNull } from '#source/client/app/api-client';
import { accessTexts } from '#source/client/texts/access-texts';
import { AccessKind, accessKindOrNull } from '#source/infrastructure/access-kind';
import { valueAt } from '#source/infrastructure/json-values';
import { ACCESS_PATH } from '#source/infrastructure/wire-format';

const EMAILS_PATH = '/api/access-emails';
const VISITOR_WAIT_IN_MILLISECONDS = 4000;

export async function canManageAccess(): Promise<boolean> {
  const { isOwner } = await loadRole();
  return isOwner;
}

export async function loadAccessEmails(): Promise<AccessList> {
  const { body, failure } = await callApi(EMAILS_PATH);
  if (failure != null) {
    return { emails: [], failure };
  }
  const listed = valueAt(body, 'emails');
  return Array.isArray(listed)
    ? { emails: listed.flatMap((entry) => accessEmails(entry)), failure: null }
    : { emails: [], failure: accessTexts.failure };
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
  const isAdministrator = valueAt(body, 'isAdministrator') === true;
  const isOwner = valueAt(body, 'canManageAccess') === true;
  if (failure == null) {
    setAdministratorRole({
      isAdministrator,
      isOwner,
      isSole: valueAt(body, 'isSoleAdministrator') === true,
    });
  }
  return { failure, isAdministrator, isOwner };
}

export async function allowEmail(email: string, access: NewAccess): Promise<AllowedAnswer> {
  const { body, failure } = await callApi(EMAILS_PATH, jsonOptions('POST', { email, ...access }));
  const [entry = null] = accessEmails(body);
  return { entry, failure: failure ?? (entry == null ? accessTexts.failure : null) };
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

export async function changeAdministrator(
  email: string,
  isAdministrator: boolean,
): Promise<string | null> {
  const { failure } = await callApi(emailPath(email), jsonOptions('PATCH', { isAdministrator }));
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
          email,
          expiresAt: textOrNull(valueAt(entry, 'expiresAt')),
          hasCalendarLink: valueAt(entry, 'hasCalendarLink') === true,
          id: textOrNull(valueAt(entry, 'id')) ?? '',
          isAdministrator: valueAt(entry, 'isAdministrator') === true,
          isOnline: valueAt(entry, 'isOnline') === true,
          isOwner: valueAt(entry, 'isOwner') === true,
          kind: accessKindOrNull(valueAt(entry, 'kind')) ?? AccessKind.FAMILY,
          lastSeenAt: textOrNull(valueAt(entry, 'lastSeenAt')),
          personId: textOrNull(valueAt(entry, 'personId')),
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
  email: string;
  expiresAt: string | null;
  hasCalendarLink: boolean;
  id: string;
  isAdministrator: boolean;
  isOnline: boolean;
  isOwner: boolean;
  kind: AccessKind;
  lastSeenAt: string | null;
  personId: string | null;
  sessionEndsAt: string | null;
};

type AccessList = { emails: ReadonlyArray<AccessEmail>; failure: string | null };

type AllowedAnswer = { entry: AccessEmail | null; failure: string | null };

type LinkedPerson = { personId: string | null };

export type NewAccess = LinkedPerson & SentTerm;

type RoleAnswer = { failure: string | null; isAdministrator: boolean; isOwner: boolean };

export type SentTerm = { dayCount: number | null; kind: AccessKind };

type TermAnswer = { expiresAt: string | null; failure: string | null };

export type Visitor = {
  isAnswered: boolean;
  isNew: boolean;
  linkedPersonId: string | null;
  sessionSeconds: number | null;
};

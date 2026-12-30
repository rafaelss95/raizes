import { callApi, jsonOptions, textOrNull } from '#source/client/app/api-client';
import { accessTexts } from '#source/client/texts/access-texts';
import { valueAt } from '#source/infrastructure/json-values';

const ACCESS_PATH = '/api/access';
const EMAILS_PATH = '/api/access-emails';
const VISITOR_WAIT_IN_MILLISECONDS = 4000;

export async function canManageAccess(): Promise<boolean> {
  const { isAdministrator } = await loadRole();
  return isAdministrator;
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

export async function loadLinkedPersonId(): Promise<string | null> {
  const signal = AbortSignal.timeout(VISITOR_WAIT_IN_MILLISECONDS);
  const { body } = await callApi(ACCESS_PATH, { signal });
  return textOrNull(valueAt(body, 'personId'));
}

export async function loadRole(): Promise<RoleAnswer> {
  const { body, failure } = await callApi(ACCESS_PATH);
  return { failure, isAdministrator: valueAt(body, 'canManageAccess') === true };
}

export async function allowEmail(email: string, personId: string | null): Promise<AllowedAnswer> {
  const { body, failure } = await callApi(EMAILS_PATH, jsonOptions('POST', { email, personId }));
  return { email: textOrNull(valueAt(body, 'email')) ?? email, failure };
}

export async function blockEmail(email: string): Promise<string | null> {
  const { failure } = await callApi(emailPath(email), { method: 'DELETE' });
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
          isAdministrator: valueAt(entry, 'isAdministrator') === true,
          personId: textOrNull(valueAt(entry, 'personId')),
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
  isAdministrator: boolean;
  personId: string | null;
};

type AccessList = { emails: ReadonlyArray<AccessEmail>; failure: string | null };

type AllowedAnswer = { email: string; failure: string | null };

type RoleAnswer = { failure: string | null; isAdministrator: boolean };

import type { JsonRecord } from '#source/infrastructure/json-values';
import { accessTexts } from '#source/client/texts/access-texts';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { wireFields } from '#source/infrastructure/wire-format';

const ACCESS_PATH = '/api/access';
const EMAILS_PATH = '/api/access-emails';
const VISITOR_WAIT_IN_MILLISECONDS = 4000;

export async function canManageAccess(): Promise<boolean> {
  const { body } = await callApi(ACCESS_PATH);
  return valueAt(body, 'canManageAccess') === true;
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

async function callApi(path: string, options: RequestInit = {}): Promise<ApiAnswer> {
  try {
    const response = await fetch(path, { ...options, redirect: 'manual' });
    if (response.type === 'opaqueredirect') {
      return { body: null, failure: accessTexts.sessionEnded };
    }
    const body = parsedJson(await response.text());
    return response.ok && isRecord(body)
      ? { body, failure: null }
      : {
          body: null,
          failure: textOrNull(valueAt(body, wireFields.failure)) ?? accessTexts.failure,
        };
  } catch {
    return { body: null, failure: accessTexts.failure };
  }
}

function emailPath(email: string): string {
  return `${EMAILS_PATH}/${encodeURIComponent(email)}`;
}

function jsonOptions(method: string, body: JsonRecord): RequestInit {
  return { body: JSON.stringify(body), headers: { 'content-type': 'application/json' }, method };
}

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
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

type ApiAnswer = { body: unknown; failure: string | null };

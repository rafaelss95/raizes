import { accessTexts } from '#source/client/texts/access-texts';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { wireFields } from '#source/infrastructure/wire-format';

const ACCESS_PATH = '/api/access';
const EMAILS_PATH = '/api/access-emails';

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

export async function allowEmail(email: string): Promise<AllowedAnswer> {
  const { body, failure } = await callApi(EMAILS_PATH, {
    body: JSON.stringify({ email }),
    headers: { 'content-type': 'application/json' },
    method: 'POST',
  });
  return { email: textOrNull(valueAt(body, 'email')) ?? email, failure };
}

export async function blockEmail(email: string): Promise<string | null> {
  const path = `${EMAILS_PATH}/${encodeURIComponent(email)}`;
  const { failure } = await callApi(path, { method: 'DELETE' });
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

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export type AccessEmail = {
  addedAt: string | null;
  addedBy: string | null;
  email: string;
  isAdministrator: boolean;
};

type AccessList = { emails: ReadonlyArray<AccessEmail>; failure: string | null };

type AllowedAnswer = { email: string; failure: string | null };

type ApiAnswer = { body: unknown; failure: string | null };

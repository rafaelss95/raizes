import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { normalizedEmail } from '#source/infrastructure/email';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const ADMINISTRATOR_SEPARATOR = ',';
const DATE_LENGTH = 40;
const EMAIL_LENGTH = 254;
const JSON_TYPE = 'application/json';

function accessAdministrators(environment: Environment): ReadonlyArray<string> {
  const emails = new Set<string>();
  const configured = (environment.ACCESS_ADMINISTRATORS ?? '').split(ADMINISTRATOR_SEPARATOR);
  for (const entry of configured) {
    const email = normalizedEmail(entry);
    if (email == null) {
      continue;
    }
    emails.add(email);
  }
  return [...emails];
}

export function isAccessAdministrator(environment: Environment, email: string): boolean {
  return accessAdministrators(environment).includes(email);
}

export async function isAllowedIn(environment: Environment, email: string): Promise<boolean> {
  return (
    isAccessAdministrator(environment, email) ||
    (await environment.SUGESTOES.get(`${KeyPrefix.ACCESS}${email}`)) != null
  );
}

export async function listAccessEmails(environment: Environment): Promise<Response> {
  const administrators = accessAdministrators(environment).map((email) => ({
    addedAt: null,
    addedBy: null,
    email,
    isAdministrator: true,
  }));
  const listed = await listedEmails(environment);
  const others = listed.filter(({ email }) => !isAccessAdministrator(environment, email));
  return successResponse({ emails: [administrators, others].flat() });
}

export async function allowEmail(
  environment: Environment,
  request: Request,
  administrator: string,
): Promise<Response> {
  if (!(request.headers.get('content-type') ?? '').startsWith(JSON_TYPE)) {
    throw new RefusalError(HttpStatus.WRONG_KIND, copy.text.invalidSubmission);
  }
  const body = parsedJson(await request.text());
  const email = normalizedEmail(cleanText(valueAt(body, 'email'), EMAIL_LENGTH + 1));
  if (email == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.invalidEmail);
  }
  if (await isAllowedIn(environment, email)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.alreadyAllowed);
  }
  const entry = { addedAt: new Date().toISOString(), addedBy: administrator };
  await environment.SUGESTOES.put(`${KeyPrefix.ACCESS}${email}`, JSON.stringify(entry));
  return successResponse({ email });
}

export async function blockEmail(environment: Environment, text: string): Promise<Response> {
  const email = normalizedEmail(text);
  if (email == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.invalidEmail);
  }
  if (isAccessAdministrator(environment, email)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorStays);
  }
  await environment.SUGESTOES.delete(`${KeyPrefix.ACCESS}${email}`);
  return successResponse({ email });
}

async function listedEmails(environment: Environment): Promise<ReadonlyArray<AccessEmail>> {
  const names: string[] = [];
  let cursor: string | null = null;
  do {
    const page = await environment.SUGESTOES.list({
      prefix: KeyPrefix.ACCESS,
      ...(cursor != null && { cursor }),
    });
    names.push(...page.keys.map(({ name }) => name));
    cursor = page.list_complete ? null : (page.cursor ?? null);
  } while (cursor != null);
  return Promise.all(
    names.map(async (name) => {
      const entry = parsedJson(await environment.SUGESTOES.get(name));
      return {
        addedAt: cleanText(valueAt(entry, 'addedAt'), DATE_LENGTH),
        addedBy: cleanText(valueAt(entry, 'addedBy'), EMAIL_LENGTH),
        email: name.slice(KeyPrefix.ACCESS.length),
        isAdministrator: false,
      };
    }),
  );
}

type AccessEmail = JsonRecord & EmailField;

type EmailField = { email: string };

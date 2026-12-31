import type { SentAccess, StoredAccess } from '#source/infrastructure/access-kind';
import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { NewsReach } from '#source/infrastructure/family-updates';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { Presence } from '#source/infrastructure/visits';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { digestOf } from '#source/infrastructure/access';
import {
  AccessKind,
  isGuestKind,
  sentAccess,
  storedAccess,
} from '#source/infrastructure/access-kind';
import { administratorOf, isBranchAdministrator } from '#source/infrastructure/administrators';
import { cancelCalendarLinks, emailsWithCalendar } from '#source/infrastructure/calendar-links';
import { normalizedEmail } from '#source/infrastructure/email';
import { newsReach } from '#source/infrastructure/family-updates';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { isOwner, ownersOf } from '#source/infrastructure/owners';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { tourKey } from '#source/infrastructure/tour';
import { forgetVisit, presenceOf } from '#source/infrastructure/visits';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const DATE_LENGTH = 40;
const EMAIL_LENGTH = 254;
const ID_LENGTH = 12;
const UNREADABLE_TERM = '1970-01-01T00:00:00.000Z';
const PERSON_ID_LENGTH = 80;
const familyAccess: StoredAccess = { expiresAt: null, hasEnded: false, kind: AccessKind.FAMILY };

export async function accessKindOf(
  environment: Environment,
  email: string,
): Promise<AccessKind | null> {
  if (isOwner(environment, email)) {
    return AccessKind.FAMILY;
  }
  const text = await environment.SUGESTOES.get(`${KeyPrefix.ACCESS}${email}`);
  if (text == null) {
    return null;
  }
  const { hasEnded, kind } = storedAccess(text);
  return hasEnded ? null : kind;
}

export async function listAccessEmails(environment: Environment): Promise<Response> {
  const withCalendar = await emailsWithCalendar(environment);
  const owners = await Promise.all(
    ownersOf(environment).map((email) => ownerEntry(environment, email)),
  );
  const listed = await listedEmails(environment);
  const others = listed.filter(({ email }) => !isOwner(environment, email));
  return successResponse({
    emails: [owners, others].flat().map((entry) => markedEntry(entry, withCalendar)),
  });
}

export async function allowEmail(
  environment: Environment,
  request: Request,
  administrator: string,
): Promise<Response> {
  const body = await sentBody(request);
  const email = requiredEmail(cleanText(valueAt(body, 'email'), EMAIL_LENGTH + 1));
  if (isOwner(environment, email) || (await isListed(environment, email))) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.alreadyAllowed);
  }
  const access = requiredAccess(body);
  const entry = { addedAt: new Date().toISOString(), addedBy: administrator, ...access };
  const sentId = isGuestKind(access.kind) ? null : valueAt(body, 'personId');
  await requireFreePerson(environment, email, sentId);
  const personId = await storeLink(environment, email, sentId);
  await environment.SUGESTOES.put(`${KeyPrefix.ACCESS}${email}`, JSON.stringify(entry));
  return successResponse({ email, id: await idFor(email), ...access, personId });
}

export async function blockEmail(environment: Environment, text: string): Promise<Response> {
  const email = requiredEmail(text);
  if (isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorStays);
  }
  await environment.SUGESTOES.delete(`${KeyPrefix.ACCESS}${email}`);
  await environment.SUGESTOES.delete(`${KeyPrefix.ACCESS_PERSON}${email}`);
  await environment.SUGESTOES.delete(`${KeyPrefix.ADMINISTRATOR}${email}`);
  await environment.SUGESTOES.delete(`${KeyPrefix.EMAIL_NEWS_TOLD}${email}`);
  await environment.SUGESTOES.delete(tourKey(email));
  await forgetVisit(environment, email);
  await cancelCalendarLinks(environment, email);
  return successResponse({ email });
}

export async function changeEmail(
  environment: Environment,
  request: Request,
  text: string,
  owner: string,
): Promise<Response> {
  const email = requiredEmail(text);
  const body = await sentBody(request);
  if (isRecord(body) && 'isAdministrator' in body) {
    return changeAdministrator(environment, email, { body, owner });
  } else if (valueAt(body, 'hasCalendarLink') === false) {
    await cancelCalendarLinks(environment, email);
    return successResponse({ email, hasCalendarLink: false });
  }
  return isRecord(body) && 'kind' in body
    ? changeAccess(environment, email, body)
    : linkPerson(environment, email, body);
}

export async function familyMembers(
  environment: Environment,
): Promise<ReadonlyArray<FamilyMember>> {
  const owners = ownersOf(environment);
  const listed = await listedEmails(environment);
  const relatives = listed.flatMap(({ email, kind }) =>
    isGuestKind(kind) || owners.includes(email) ? [] : [email],
  );
  return Promise.all(
    [owners, relatives]
      .flat()
      .map(async (email) => ({
        administrator: await administratorOf(environment, email),
        email,
        hears: await newsReach(environment, email),
        personId: await linkedPersonId(environment, email),
      })),
  );
}

async function ownerEntry(environment: Environment, email: string): Promise<AccessEmail> {
  return {
    addedAt: null,
    addedBy: null,
    email,
    expiresAt: null,
    id: await idFor(email),
    isAdministrator: true,
    isOwner: true,
    kind: AccessKind.FAMILY,
    personId: await linkedPersonId(environment, email),
    ...(await presenceOf(environment, email, familyAccess)),
  };
}

async function changeAccess(
  environment: Environment,
  email: string,
  body: unknown,
): Promise<Response> {
  if (isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorIsFamily);
  }
  const access = requiredAccess(body);
  const key = `${KeyPrefix.ACCESS}${email}`;
  const text = await environment.SUGESTOES.get(key);
  if (text == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.access.goneEmail);
  }
  const entry = parsedJson(text);
  await environment.SUGESTOES.put(
    key,
    JSON.stringify({ ...(isRecord(entry) && entry), ...access }),
  );
  if (isGuestKind(access.kind)) {
    await storeLink(environment, email, null);
    await environment.SUGESTOES.delete(`${KeyPrefix.ADMINISTRATOR}${email}`);
    await cancelCalendarLinks(environment, email);
  }
  return successResponse({ email, ...access });
}

async function changeAdministrator(
  environment: Environment,
  email: string,
  { body, owner }: RoleChange,
): Promise<Response> {
  const isAdministrator = valueAt(body, 'isAdministrator');
  if (typeof isAdministrator !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  } else if (isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorStays);
  }
  const key = `${KeyPrefix.ADMINISTRATOR}${email}`;
  if (!isAdministrator) {
    await environment.SUGESTOES.delete(key);
    return successResponse({ email, isAdministrator });
  }
  const kind = await accessKindOf(environment, email);
  if (kind == null || isGuestKind(kind)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorIsFamily);
  } else if ((await linkedPersonId(environment, email)) == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorNeedsPerson);
  }
  const entry = { addedAt: new Date().toISOString(), addedBy: owner };
  await environment.SUGESTOES.put(key, JSON.stringify(entry));
  return successResponse({ email, isAdministrator });
}

async function linkPerson(
  environment: Environment,
  email: string,
  body: unknown,
): Promise<Response> {
  const sentId = valueAt(body, 'personId');
  const isUnlink = sentId == null && isRecord(body) && 'personId' in body;
  const isPersonId = typeof sentId === 'string' && cleanText(sentId, PERSON_ID_LENGTH).length > 0;
  if (!isUnlink && !isPersonId) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  await requireFreePerson(environment, email, sentId);
  const personId = await storeLink(environment, email, sentId);
  if (personId == null) {
    await environment.SUGESTOES.delete(`${KeyPrefix.ADMINISTRATOR}${email}`);
  }
  return successResponse({ email, personId });
}

async function idFor(email: string): Promise<string> {
  const digest = await digestOf(email);
  return digest.slice(0, ID_LENGTH);
}

export function linkedPersonId(environment: Environment, email: string): Promise<string | null> {
  return environment.SUGESTOES.get(`${KeyPrefix.ACCESS_PERSON}${email}`);
}

async function isListed(environment: Environment, email: string): Promise<boolean> {
  return (await environment.SUGESTOES.get(`${KeyPrefix.ACCESS}${email}`)) != null;
}

async function listedEmail(environment: Environment, name: string): Promise<AccessEmail> {
  const email = name.slice(KeyPrefix.ACCESS.length);
  const text = await environment.SUGESTOES.get(name);
  const entry = parsedJson(text);
  const access = storedAccess(text);
  const { expiresAt, hasEnded, kind } = access;
  return {
    addedAt: cleanText(valueAt(entry, 'addedAt'), DATE_LENGTH),
    addedBy: cleanText(valueAt(entry, 'addedBy'), EMAIL_LENGTH),
    email,
    expiresAt: hasEnded ? (expiresAt ?? UNREADABLE_TERM) : expiresAt,
    id: await idFor(email),
    isAdministrator: !isGuestKind(kind) && (await isBranchAdministrator(environment, email)),
    isOwner: false,
    kind,
    personId: await linkedPersonId(environment, email),
    ...(await presenceOf(environment, email, access)),
  };
}

function markedEntry(entry: AccessEmail, withCalendar: ReadonlySet<unknown>): AccessEmail {
  return { ...entry, hasCalendarLink: withCalendar.has(entry.email) };
}

async function listedEmails(environment: Environment): Promise<ReadonlyArray<AccessEmail>> {
  const keys = await storedKeys(environment, KeyPrefix.ACCESS);
  return Promise.all(keys.map(({ name }) => listedEmail(environment, name)));
}

function requiredAccess(body: unknown): SentAccess {
  const access = sentAccess(body);
  if (access == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  return access;
}

function requiredEmail(text: string): string {
  const email = normalizedEmail(text);
  if (email == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.invalidEmail);
  }
  return email;
}

async function requireFreePerson(
  environment: Environment,
  email: string,
  sentId: unknown,
): Promise<void> {
  const others = ownersOf(environment).filter((other) => other !== email);
  const taken = await Promise.all(others.map((other) => linkedPersonId(environment, other)));
  if (sentId != null && taken.some((personId) => personId === sentId)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorPerson);
  }
}

async function storeLink(
  environment: Environment,
  email: string,
  sentId: unknown,
): Promise<string | null> {
  const key = `${KeyPrefix.ACCESS_PERSON}${email}`;
  const personId = cleanText(sentId, PERSON_ID_LENGTH);
  if (personId.length === 0) {
    await environment.SUGESTOES.delete(key);
    return null;
  }
  await environment.SUGESTOES.put(key, personId);
  return personId;
}

type AccessEmail = AccessFields & JsonRecord & Presence;

type AccessFields = { email: string; kind: AccessKind };

export type FamilyMember = {
  administrator: Administrator | null;
  email: string;
  hears: NewsReach;
  personId: string | null;
};

type RoleChange = { body: JsonRecord; owner: string };

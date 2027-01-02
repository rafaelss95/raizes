import type { GivenProfile, SentAccess, StoredAccess } from '#source/infrastructure/access-profile';
import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { NewsReach } from '#source/infrastructure/family-updates';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { Presence } from '#source/infrastructure/visits';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { digestOf } from '#source/infrastructure/access';
import { AccessAction, accessLog, recordAccessChange } from '#source/infrastructure/access-log';
import {
  AccessProfile,
  chosenBranches,
  isAdministratorProfile,
  isGuestProfile,
  sentAccess,
  storedAccess,
} from '#source/infrastructure/access-profile';
import { accessRules } from '#source/infrastructure/access-rules';
import { administratorOf } from '#source/infrastructure/administrators';
import { cancelCalendarLinks, emailsWithCalendar } from '#source/infrastructure/calendar-links';
import { normalizedEmail } from '#source/infrastructure/email';
import { newsReach } from '#source/infrastructure/family-updates';
import { HttpStatus } from '#source/infrastructure/http-status';
import {
  cleanText,
  isRecord,
  parsedJson,
  textsOf,
  valueAt,
} from '#source/infrastructure/json-values';
import { isOwner, ownersOf } from '#source/infrastructure/owners';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import {
  accessProfileOf,
  accessProfiles,
  linkedPersonId,
} from '#source/infrastructure/stored-profiles';
import { tourKey } from '#source/infrastructure/tour';
import { forgetVisit, presenceOf } from '#source/infrastructure/visits';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const DATE_LENGTH = 40;
const EMAIL_LENGTH = 254;
const ID_LENGTH = 12;
const UNREADABLE_TERM = '1970-01-01T00:00:00.000Z';
const PERSON_ID_LENGTH = 80;
const familyAccess: StoredAccess = {
  expiresAt: null,
  hasEnded: false,
  profile: AccessProfile.FAMILY,
};

export async function listAccessEmails(environment: Environment): Promise<Response> {
  const withCalendar = await emailsWithCalendar(environment);
  const owners = await Promise.all(
    ownersOf(environment).map((email) => ownerEntry(environment, email)),
  );
  const listed = await listedEmails(environment);
  const others = listed.filter(({ email }) => !isOwner(environment, email));
  return successResponse({
    emails: [owners, others].flat().map((entry) => markedEntry(entry, withCalendar)),
    log: await accessLog(environment),
    profiles: await accessProfiles(environment),
  });
}

export async function allowEmail(
  environment: Environment,
  request: Request,
  adder: EmailAdder,
): Promise<Response> {
  const body = await sentBody(request);
  const email = requiredEmail(cleanText(valueAt(body, 'email'), EMAIL_LENGTH + 1));
  if (isOwner(environment, email) || (await hasAccess(environment, email))) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.alreadyAllowed);
  }
  const access = requiredAccess(body);
  if (!adder.profiles.includes(access.profile)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.profileRefusal);
  }
  const entry = { addedAt: new Date().toISOString(), addedBy: adder.email, ...access };
  const sentId = isGuestProfile(access.profile) ? null : valueAt(body, 'personId');
  requirePerson(access, sentId);
  await requireFreePerson(environment, email, sentId);
  const personId = await storeLink(environment, email, sentId);
  await environment.SUGESTOES.put(`${KeyPrefix.ACCESS}${email}`, JSON.stringify(entry));
  await recordAccessChange(environment, {
    action: AccessAction.ADDED,
    by: adder.email,
    email,
    value: access.profile,
  });
  return successResponse({ email, id: await idFor(email), ...access, personId });
}

export async function blockEmail(
  environment: Environment,
  text: string,
  owner: string,
): Promise<Response> {
  const email = requiredEmail(text);
  if (isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorStays);
  }
  await environment.SUGESTOES.delete(`${KeyPrefix.ACCESS}${email}`);
  await environment.SUGESTOES.delete(`${KeyPrefix.ACCESS_PERSON}${email}`);
  await environment.SUGESTOES.delete(`${KeyPrefix.EMAIL_NEWS_TOLD}${email}`);
  await environment.SUGESTOES.delete(tourKey(email));
  await forgetVisit(environment, email);
  await cancelCalendarLinks(environment, email);
  await recordAccessChange(environment, {
    action: AccessAction.REMOVED,
    by: owner,
    email,
    value: '',
  });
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
  if (valueAt(body, 'hasCalendarLink') === false) {
    await cancelCalendarLinks(environment, email);
    return successResponse({ email, hasCalendarLink: false });
  }
  if (isRecord(body) && 'branches' in body) {
    return changeBranches(environment, email, { body, owner });
  }
  return isRecord(body) && 'profile' in body
    ? changeAccess(environment, email, { body, owner })
    : linkPerson(environment, email, { body, owner });
}

export async function familyMembers(
  environment: Environment,
): Promise<ReadonlyArray<FamilyMember>> {
  const owners = ownersOf(environment);
  const listed = await listedEmails(environment);
  const relatives = listed.flatMap(({ email, profile }) =>
    isGuestProfile(profile) || owners.includes(email) ? [] : [email],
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
    branches: [],
    email,
    expiresAt: null,
    id: await idFor(email),
    personId: await linkedPersonId(environment, email),
    profile: AccessProfile.OWNER,
    ...(await presenceOf(environment, email, familyAccess)),
  };
}

async function changeAccess(
  environment: Environment,
  email: string,
  { body, owner }: SentChange,
): Promise<Response> {
  if (isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.ownerKeepsProfile);
  }
  const access = requiredAccess(body);
  requirePerson(access, await linkedPersonId(environment, email));
  const key = `${KeyPrefix.ACCESS}${email}`;
  const text = await environment.SUGESTOES.get(key);
  if (text == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.access.goneEmail);
  }
  const { addedAt, addedBy } = addition(parsedJson(text));
  await environment.SUGESTOES.put(key, JSON.stringify({ addedAt, addedBy, ...access }));
  if (isGuestProfile(access.profile)) {
    await storeLink(environment, email, null);
    await cancelCalendarLinks(environment, email);
  }
  await recordAccessChange(environment, {
    action: AccessAction.PROFILE,
    by: owner,
    email,
    value: access.profile,
  });
  return successResponse({ email, ...access });
}

async function changeBranches(
  environment: Environment,
  email: string,
  { body, owner }: SentChange,
): Promise<Response> {
  const sent = valueAt(body, 'branches');
  const branches = [...new Set(textsOf(sent))];
  const { branchesByPerson } = await accessRules(environment);
  const known = new Set([...branchesByPerson.values()].flat());
  const isKnown = Array.isArray(sent) && branches.every((branch) => known.has(branch));
  const key = `${KeyPrefix.ACCESS}${email}`;
  const text = await environment.SUGESTOES.get(key);
  if (!isKnown || isOwner(environment, email) || !isAdministratorEntry(text)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const entry = { ...addition(parsedJson(text)), branches, profile: AccessProfile.ADMINISTRATOR };
  await environment.SUGESTOES.put(key, JSON.stringify(entry));
  await recordAccessChange(environment, {
    action: AccessAction.BRANCHES,
    by: owner,
    email,
    value: branches.join(VALUE_SEPARATOR),
  });
  return successResponse({ branches, email });
}

async function linkPerson(
  environment: Environment,
  email: string,
  { body, owner }: SentChange,
): Promise<Response> {
  const sentId = valueAt(body, 'personId');
  const isUnlink = sentId == null && isRecord(body) && 'personId' in body;
  const isPersonId = typeof sentId === 'string' && cleanText(sentId, PERSON_ID_LENGTH).length > 0;
  if (!isUnlink && !isPersonId) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  await requireFreePerson(environment, email, sentId);
  if (isUnlink && (await accessProfileOf(environment, email)) === AccessProfile.ADMINISTRATOR) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorKeepsPerson);
  }
  const personId = await storeLink(environment, email, sentId);
  await recordAccessChange(environment, {
    action: AccessAction.LINKED,
    by: owner,
    email,
    value: personId ?? '',
  });
  return successResponse({ email, personId });
}

function addition(entry: unknown): Addition {
  return {
    addedAt: cleanText(valueAt(entry, 'addedAt'), DATE_LENGTH),
    addedBy: cleanText(valueAt(entry, 'addedBy'), EMAIL_LENGTH),
  };
}

async function hasAccess(environment: Environment, email: string): Promise<boolean> {
  return (await accessProfileOf(environment, email)) != null;
}

async function idFor(email: string): Promise<string> {
  const digest = await digestOf(email);
  return digest.slice(0, ID_LENGTH);
}

function isAdministratorEntry(text: string | null): boolean {
  return text != null && isAdministratorProfile(storedAccess(text).profile);
}

async function listedEmail(environment: Environment, name: string): Promise<AccessEmail> {
  const email = name.slice(KeyPrefix.ACCESS.length);
  const text = await environment.SUGESTOES.get(name);
  const entry = parsedJson(text);
  const access = storedAccess(text);
  const { expiresAt, hasEnded, profile } = access;
  return {
    ...addition(entry),
    branches: chosenBranches(text),
    email,
    expiresAt: hasEnded ? (expiresAt ?? UNREADABLE_TERM) : expiresAt,
    id: await idFor(email),
    personId: await linkedPersonId(environment, email),
    profile,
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

function requirePerson({ profile }: SentAccess, personId: unknown): void {
  if (
    profile === AccessProfile.ADMINISTRATOR &&
    cleanText(personId, PERSON_ID_LENGTH).length === 0
  ) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.access.administratorNeedsPerson);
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

type AccessFields = { email: string; profile: AccessProfile };

type Addition = { addedAt: string; addedBy: string };

export type EmailAdder = { email: string; profiles: ReadonlyArray<GivenProfile> };

export type FamilyMember = {
  administrator: Administrator | null;
  email: string;
  hears: NewsReach;
  personId: string | null;
};

type SentChange = { body: unknown; owner: string };

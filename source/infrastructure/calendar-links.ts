import type { Environment, StoredKey } from '#source/infrastructure/cloudflare';
import { digestOf } from '#source/infrastructure/access';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const TOKEN_LENGTH_IN_BYTES = 32;
const TOKEN_PATTERN = /^[\w-]{43}$/u;

export async function calendarLinkOf(
  environment: Environment,
  email: string,
): Promise<CalendarLink | null> {
  const names = await linkNames(environment, email);
  const texts = await Promise.all(names.map((name) => environment.SUGESTOES.get(name)));
  return texts.flatMap((text) => readLink(text) ?? []).at(0) ?? null;
}

export async function cancelCalendarLinks(environment: Environment, email: string): Promise<void> {
  const names = await linkNames(environment, email);
  await Promise.all(names.map((name) => environment.SUGESTOES.delete(name)));
}

export async function emailsWithCalendar(environment: Environment): Promise<ReadonlySet<unknown>> {
  const keys = await storedKeys(environment, KeyPrefix.CALENDAR_LINK);
  return new Set(keys.map((key) => emailOf(key)));
}

export async function linkWithToken(
  environment: Environment,
  token: string,
): Promise<CalendarLink | null> {
  return TOKEN_PATTERN.test(token)
    ? readLink(await environment.SUGESTOES.get(await keyOf(token)))
    : null;
}

export function newCalendarLink(email: string): CalendarLink {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_LENGTH_IN_BYTES));
  const token = btoa(String.fromCodePoint(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace('=', '');
  return { email, hasMemories: false, token };
}

export async function storeCalendarLink(
  environment: Environment,
  link: CalendarLink,
): Promise<void> {
  await environment.SUGESTOES.put(await keyOf(link.token), JSON.stringify(link), {
    metadata: { email: link.email },
  });
}

function emailOf({ metadata }: StoredKey): unknown {
  return valueAt(metadata, 'email');
}

async function keyOf(token: string): Promise<string> {
  return `${KeyPrefix.CALENDAR_LINK}${await digestOf(token)}`;
}

async function linkNames(environment: Environment, email: string): Promise<ReadonlyArray<string>> {
  const keys = await storedKeys(environment, KeyPrefix.CALENDAR_LINK);
  return keys.flatMap((key) => (emailOf(key) === email ? [key.name] : []));
}

function readLink(text: string | null): CalendarLink | null {
  const entry = parsedJson(text);
  const email = valueAt(entry, 'email');
  const token = valueAt(entry, 'token');
  return typeof email === 'string' && typeof token === 'string'
    ? { email, hasMemories: valueAt(entry, 'hasMemories') === true, token }
    : null;
}

export type CalendarLink = { email: string; hasMemories: boolean; token: string };

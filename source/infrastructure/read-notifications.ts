import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Environment, StoredKey } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const ACCEPTED_LEAD_IN_MILLISECONDS = 60_000;
const ALL_FLAG = 'all';
const DATE_LENGTH = 40;
const ID_PATTERN = /^[\w-]{1,60}$/u;
const MAXIMUM_ID_COUNT = 10_000;
const READ_FLAG = 'read';
const UNREAD_FLAG = 'unread';

export async function markAllNotifications(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const body = await sentBody(request);
  const sentIds = notificationIds(valueAt(body, 'ids'));
  const markedAt = chosenMoment(body);
  const choices = await storedChoices(environment, email);
  const earlier = choices.filter((choice) => momentOf(choice.markedAt) < momentOf(markedAt));
  const ids = [...new Set([[...resolvedIds(earlier)], sentIds].flat())].slice(-MAXIMUM_ID_COUNT);
  await environment.SUGESTOES.put(
    `${KeyPrefix.NOTIFICATION_MARK}${email}:${markedAt}:${crypto.randomUUID()}`,
    JSON.stringify(ids),
    { metadata: { flag: ALL_FLAG, markedAt } },
  );
  await Promise.all(earlier.map(({ key }) => environment.SUGESTOES.delete(key)));
  return successResponse({ readIds: ids });
}

export async function markNotification(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const body = await sentBody(request);
  const [id] = notificationIds([valueAt(body, 'id')]);
  const isRead = valueAt(body, 'isRead');
  if (id == null || typeof isRead !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const markedAt = chosenMoment(body);
  const metadata = { flag: isRead ? READ_FLAG : UNREAD_FLAG, markedAt };
  const key = `${KeyPrefix.NOTIFICATION_MARK}${email}:${markedAt}:${id}`;
  await environment.SUGESTOES.put(key, '', { metadata });
  return successResponse({ id, isRead });
}

export async function readNotificationIds(
  environment: Environment,
  email: string,
): Promise<ReadonlySet<string>> {
  return resolvedIds(await storedChoices(environment, email));
}

function chosenMoment(body: unknown): string {
  const now = Date.now();
  const sentText = cleanText(valueAt(body, 'markedAt'), DATE_LENGTH);
  const sentAt = instantOrNull(sentText)?.getTime() ?? now;
  const isTooFarAhead = sentAt - now > ACCEPTED_LEAD_IN_MILLISECONDS;
  return new Date(isTooFarAhead ? now : sentAt).toISOString();
}

function notificationIds(value: unknown): ReadonlyArray<string> {
  const values: ReadonlyArray<unknown> = Array.isArray(value) ? value : [];
  return values
    .slice(0, MAXIMUM_ID_COUNT)
    .filter((id): id is string => typeof id === 'string' && ID_PATTERN.test(id));
}

function resolvedIds(choices: ReadonlyArray<StoredChoice>): ReadonlySet<string> {
  const readIds = new Set<string>();
  const sortedChoices = choices.toSorted(
    (one, other) =>
      momentOf(one.markedAt) - momentOf(other.markedAt) ||
      Number(other.isForAll) - Number(one.isForAll),
  );
  for (const { ids, isRead } of sortedChoices) {
    for (const id of ids) {
      if (isRead) {
        readIds.add(id);
      } else {
        readIds.delete(id);
      }
    }
  }
  return readIds;
}

function momentOf(text: string): number {
  return instantOrNull(text)?.getTime() ?? 0;
}

async function storedChoice(
  environment: Environment,
  { metadata, name }: StoredKey,
): Promise<StoredChoice> {
  const flag = valueAt(metadata, 'flag');
  return {
    ids: notificationIds(
      flag === ALL_FLAG
        ? parsedJson(await environment.SUGESTOES.get(name))
        : [name.split(':').at(-1)],
    ),
    isForAll: flag === ALL_FLAG,
    isRead: flag !== UNREAD_FLAG,
    key: name,
    markedAt: cleanText(valueAt(metadata, 'markedAt'), DATE_LENGTH),
  };
}

async function storedChoices(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<StoredChoice>> {
  const keys = await storedKeys(environment, `${KeyPrefix.NOTIFICATION_MARK}${email}:`);
  return Promise.all(keys.map((key) => storedChoice(environment, key)));
}

type StoredChoice = {
  ids: ReadonlyArray<string>;
  isForAll: boolean;
  isRead: boolean;
  key: string;
  markedAt: string;
};

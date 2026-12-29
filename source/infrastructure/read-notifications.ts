import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const DATE_LENGTH = 40;
const ID_PATTERN = /^[\w-]{1,60}$/u;
const LONGEST_DELAY_IN_MILLISECONDS = 60_000;
const MAXIMUM_ID_COUNT = 3000;
const READ_FLAG = 'read';
const UNREAD_FLAG = 'unread';

export async function markAllNotifications(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const body = await sentBody(request);
  const sentIds = notificationIds(valueAt(body, 'ids'));
  const chosenAt = chosenMoment(body);
  const { marks, readAll } = await storedMarks(environment, email);
  const readAt = momentOf(readAll.readAt) > momentOf(chosenAt) ? readAll.readAt : chosenAt;
  const earlierMarks = marks.filter(({ markedAt }) => momentOf(markedAt) <= momentOf(readAt));
  const readIds = new Set([[...resolvedIds(readAll, earlierMarks)], sentIds].flat());
  const ids = [...readIds].slice(-MAXIMUM_ID_COUNT);
  await environment.SUGESTOES.put(
    `${KeyPrefix.NOTIFICATIONS_READ}${email}`,
    JSON.stringify({ ids, readAt }),
  );
  await Promise.all(earlierMarks.map(({ key }) => environment.SUGESTOES.delete(key)));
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
  const { marks, readAll } = await storedMarks(environment, email);
  return resolvedIds(readAll, marks);
}

function chosenMoment(body: unknown): string {
  const now = Date.now();
  const sentText = cleanText(valueAt(body, 'markedAt'), DATE_LENGTH);
  const sentAt = instantOrNull(sentText)?.getTime() ?? now;
  const moment = Math.min(now, Math.max(sentAt, now - LONGEST_DELAY_IN_MILLISECONDS));
  return new Date(moment).toISOString();
}

function notificationIds(value: unknown): ReadonlyArray<string> {
  const values: ReadonlyArray<unknown> = Array.isArray(value) ? value : [];
  return values
    .slice(0, MAXIMUM_ID_COUNT)
    .filter((id): id is string => typeof id === 'string' && ID_PATTERN.test(id));
}

function resolvedIds(
  { ids, readAt }: ReadAll,
  marks: ReadonlyArray<NotificationMark>,
): ReadonlySet<string> {
  const readIds = new Set(ids);
  const sortedMarks = marks.toSorted(
    (one, other) => momentOf(one.markedAt) - momentOf(other.markedAt),
  );
  for (const { id, isRead, markedAt } of sortedMarks) {
    if (momentOf(markedAt) < momentOf(readAt)) {
      continue;
    } else if (isRead) {
      readIds.add(id);
    } else {
      readIds.delete(id);
    }
  }
  return readIds;
}

function momentOf(text: string): number {
  return instantOrNull(text)?.getTime() ?? 0;
}

async function storedMarks(environment: Environment, email: string): Promise<StoredMarks> {
  const prefix = `${KeyPrefix.NOTIFICATION_MARK}${email}:`;
  const [keys, readAllText] = await Promise.all([
    storedKeys(environment, prefix),
    environment.SUGESTOES.get(`${KeyPrefix.NOTIFICATIONS_READ}${email}`),
  ]);
  const readAll = parsedJson(readAllText);
  return {
    marks: keys.map(({ metadata, name }) => ({
      id: name.split(':').at(-1) ?? '',
      isRead: valueAt(metadata, 'flag') === READ_FLAG,
      key: name,
      markedAt: cleanText(valueAt(metadata, 'markedAt'), DATE_LENGTH),
    })),
    readAll: {
      ids: notificationIds(valueAt(readAll, 'ids')),
      readAt: cleanText(valueAt(readAll, 'readAt'), DATE_LENGTH),
    },
  };
}

type NotificationMark = { id: string; isRead: boolean; key: string; markedAt: string };

type ReadAll = { ids: ReadonlyArray<string>; readAt: string };

type StoredMarks = { marks: ReadonlyArray<NotificationMark>; readAll: ReadAll };

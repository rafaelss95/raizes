import type { NotificationKind } from '#source/infrastructure/wire-format';
import { callApi, jsonOptions, listAt, textAt } from '#source/client/app/api-client';
import { numberOf, valueAt } from '#source/infrastructure/json-values';
import { NOTIFICATIONS_PATH, notificationKindOrNull } from '#source/infrastructure/wire-format';

const MAXIMUM_LASTING_COUNT = 500;

export async function loadNotifications(): Promise<LoadedNotifications | null> {
  const { body, failure } = await callApi(NOTIFICATIONS_PATH);
  return failure == null
    ? {
        notifications: listAt(body, 'notifications').flatMap((entry) => notificationsFrom(entry)),
        now: textAt(body, 'now'),
        readIds: listAt(body, 'readIds').filter((id) => typeof id === 'string'),
        treeAlerts: listAt(body, 'treeAlerts').map((entry) => ({
          count: numberOf(valueAt(entry, 'count')),
          createdAt: textAt(entry, 'createdAt'),
          id: textAt(entry, 'id'),
          title: textAt(entry, 'title'),
        })),
        week: weekFrom(valueAt(body, 'weekSummary')),
      }
    : null;
}

export async function saveAllRead(ids: ReadonlyArray<string>, markedAt: string): Promise<boolean> {
  const options = jsonOptions('POST', { ids, markedAt });
  const { failure } = await callApi(`${NOTIFICATIONS_PATH}/read-all`, {
    ...options,
    keepalive: ids.length <= MAXIMUM_LASTING_COUNT,
  });
  return failure == null;
}

export async function saveRead(id: string, isRead: boolean, markedAt: string): Promise<boolean> {
  const options = jsonOptions('POST', { id, isRead, markedAt });
  const { failure } = await callApi(`${NOTIFICATIONS_PATH}/read`, { ...options, keepalive: true });
  return failure == null;
}

function notificationsFrom(entry: unknown): ReadonlyArray<ServerNotification> {
  const kind = notificationKindOrNull(textAt(entry, 'kind'));
  return kind == null
    ? []
    : [
        {
          authorName: textAt(entry, 'authorName'),
          createdAt: textAt(entry, 'createdAt'),
          id: textAt(entry, 'id'),
          kind,
          message: textAt(entry, 'message'),
          subject: textAt(entry, 'subject'),
          suggestionId: textAt(entry, 'suggestionId'),
        },
      ];
}

function weekFrom(value: unknown): WeekNews | null {
  const id = textAt(value, 'id');
  return id.length === 0 ? null : { createdAt: textAt(value, 'createdAt'), id };
}

export type AlertNews = { count: number; createdAt: string; id: string; title: string };

type LoadedNotifications = {
  notifications: ReadonlyArray<ServerNotification>;
  now: string;
  readIds: ReadonlyArray<string>;
  treeAlerts: ReadonlyArray<AlertNews>;
  week: WeekNews | null;
};

export type ServerNotification = {
  authorName: string;
  createdAt: string;
  id: string;
  kind: NotificationKind;
  message: string;
  subject: string;
  suggestionId: string;
};

export type WeekNews = { createdAt: string; id: string };

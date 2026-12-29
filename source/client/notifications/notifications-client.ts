import type { NotificationKind } from '#source/infrastructure/wire-format';
import { callApi, jsonOptions, listAt, textAt } from '#source/client/app/api-client';
import { NOTIFICATIONS_PATH, notificationKindOrNull } from '#source/infrastructure/wire-format';

export async function loadNotifications(): Promise<LoadedNotifications | null> {
  const { body, failure } = await callApi(NOTIFICATIONS_PATH);
  return failure == null
    ? {
        notifications: listAt(body, 'notifications').flatMap((entry) => notificationsFrom(entry)),
        readIds: listAt(body, 'readIds').filter((id) => typeof id === 'string'),
      }
    : null;
}

export async function saveAllRead(ids: ReadonlyArray<string>): Promise<boolean> {
  const { failure } = await callApi(`${NOTIFICATIONS_PATH}/read-all`, jsonOptions('POST', { ids }));
  return failure == null;
}

export async function saveRead(id: string, isRead: boolean): Promise<boolean> {
  const options = jsonOptions('POST', { id, isRead });
  const { failure } = await callApi(`${NOTIFICATIONS_PATH}/read`, options);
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

type LoadedNotifications = {
  notifications: ReadonlyArray<ServerNotification>;
  readIds: ReadonlyArray<string>;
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

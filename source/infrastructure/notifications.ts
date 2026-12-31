import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import type { SuggestionEvent } from '#source/infrastructure/suggestion-events';
import { reachesSuggestion } from '#source/infrastructure/administrators';
import { lateCopyDay } from '#source/infrastructure/backups/late-copy';
import { readNotificationIds } from '#source/infrastructure/read-notifications';
import { successResponse } from '#source/infrastructure/responses';
import { isSentBy, storedSuggestions } from '#source/infrastructure/stored-suggestions';
import {
  NotificationKind,
  SuggestionEventKind,
  wireFields,
} from '#source/infrastructure/wire-format';

const MAXIMUM_NOTIFICATION_COUNT = 300;
const kindsForAdministrator = {
  [SuggestionEventKind.ADDED]: null,
  [SuggestionEventKind.APPROVED]: null,
  [SuggestionEventKind.QUESTION]: null,
  [SuggestionEventKind.REFUSED]: null,
  [SuggestionEventKind.REOPENED]: null,
  [SuggestionEventKind.REPLY]: NotificationKind.REPLY,
} satisfies Record<SuggestionEventKind, NotificationKind | null>;
const kindsForSender = {
  [SuggestionEventKind.ADDED]: NotificationKind.ADDED,
  [SuggestionEventKind.APPROVED]: NotificationKind.APPROVED,
  [SuggestionEventKind.QUESTION]: NotificationKind.QUESTION,
  [SuggestionEventKind.REFUSED]: NotificationKind.REFUSED,
  [SuggestionEventKind.REOPENED]: null,
  [SuggestionEventKind.REPLY]: null,
} satisfies Record<SuggestionEventKind, NotificationKind | null>;

export async function listNotifications(
  environment: Environment,
  email: string,
  administrator: Administrator | null,
): Promise<Response> {
  const [suggestions, readIds, lateDay] = await Promise.all([
    storedSuggestions(environment),
    readNotificationIds(environment, email),
    administrator?.isOwner === true ? lateCopyDay(environment, new Date()) : null,
  ]);
  const notifications = [
    lateDay == null ? [] : [backupNotification(lateDay)],
    notificationsFor(suggestions, email, administrator),
  ].flat();
  return successResponse({ notifications, now: new Date().toISOString(), readIds: [...readIds] });
}

export function notificationsFor(
  suggestions: ReadonlyArray<StoredSuggestion>,
  email: string,
  administrator: Administrator | null,
): ReadonlyArray<StoredNotification> {
  return suggestions
    .flatMap((stored) => notificationsOf(stored, email, administrator))
    .toSorted((one, other) => other.createdAt.localeCompare(one.createdAt))
    .slice(0, MAXIMUM_NOTIFICATION_COUNT);
}

function backupNotification(day: string): StoredNotification {
  return {
    authorName: '',
    createdAt: `${day}T12:00:00.000Z`,
    id: `backup-${day}`,
    kind: NotificationKind.BACKUP,
    message: '',
    subject: '',
    suggestionId: '',
  };
}

function eventKindOrNull({ kind }: SuggestionEvent, visitor: Visitor): NotificationKind | null {
  const forAdministrator = visitor.isAdministrator ? kindsForAdministrator[kind] : null;
  return forAdministrator ?? (visitor.isSender ? kindsForSender[kind] : null);
}

function notificationsOf(
  stored: StoredSuggestion,
  email: string,
  administrator: Administrator | null,
): ReadonlyArray<StoredNotification> {
  const { events, suggestion } = stored;
  const isAdministrator = administrator != null && reachesSuggestion(administrator, stored);
  const isSender = isSentBy(stored, email);
  const shared = {
    authorName: String(suggestion[wireFields.author]),
    subject: String(suggestion[wireFields.personName]),
    suggestionId: String(suggestion[wireFields.id]),
  };
  const received =
    isAdministrator && !isSender
      ? [
          {
            ...shared,
            createdAt: String(suggestion[wireFields.createdAt]),
            id: shared.suggestionId,
            kind: NotificationKind.SUGGESTION,
            message: String(suggestion[wireFields.message]),
          },
        ]
      : [];
  const answers = events.flatMap((event) => {
    const kind = eventKindOrNull(event, { isAdministrator, isSender });
    const { createdAt, id, message } = event;
    return kind == null || event.email === email
      ? []
      : [{ ...shared, createdAt, id, kind, message }];
  });
  return [received, answers].flat();
}

type NotificationFields = { createdAt: string; id: string; kind: NotificationKind };

export type StoredNotification = JsonRecord & NotificationFields;

type Visitor = { isAdministrator: boolean; isSender: boolean };

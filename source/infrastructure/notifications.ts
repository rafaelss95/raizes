import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import type { SuggestionEvent } from '#source/infrastructure/suggestion-events';
import { reachesSuggestion } from '#source/infrastructure/administrators';
import { readNotificationIds } from '#source/infrastructure/read-notifications';
import { successResponse } from '#source/infrastructure/responses';
import { isSentBy, storedSuggestions } from '#source/infrastructure/stored-suggestions';
import { openTreeAlerts, reachesAlert } from '#source/infrastructure/tree-alerts';
import {
  NotificationKind,
  SuggestionEventKind,
  wireFields,
} from '#source/infrastructure/wire-format';

const ALERT_NEWS_PREFIX = 'tree-alerts-';
const MAXIMUM_NOTIFICATION_COUNT = 300;
const TIME_MARK_PATTERN = /[-.:TZ]/gu;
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
  const [suggestions, readIds, treeAlerts] = await Promise.all([
    storedSuggestions(environment),
    readNotificationIds(environment, email),
    administrator == null ? [] : alertNews(environment, administrator),
  ]);
  const notifications = notificationsFor(suggestions, email, administrator);
  return successResponse({
    notifications,
    now: new Date().toISOString(),
    readIds: [...readIds],
    treeAlerts,
  });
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

async function alertNews(
  environment: Environment,
  administrator: Administrator,
): Promise<ReadonlyArray<AlertNews>> {
  const alerts = await openTreeAlerts(environment);
  const reached = alerts.filter((alert) => reachesAlert(administrator, alert));
  return [...Map.groupBy(reached, ({ foundAt }) => foundAt)].map(
    ([createdAt, [first, ...others]]) => ({
      count: others.length + 1,
      createdAt,
      id: `${ALERT_NEWS_PREFIX}${createdAt.replaceAll(TIME_MARK_PATTERN, '')}`,
      title: first?.title ?? '',
    }),
  );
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

type AlertNews = { count: number; createdAt: string; id: string; title: string };

type NotificationFields = { createdAt: string; id: string; kind: NotificationKind };

export type StoredNotification = JsonRecord & NotificationFields;

type Visitor = { isAdministrator: boolean; isSender: boolean };

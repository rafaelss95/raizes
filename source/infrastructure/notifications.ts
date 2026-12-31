import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import type { SuggestionEvent } from '#source/infrastructure/suggestion-events';
import { isOwnerProfile } from '#source/infrastructure/access-profile';
import { reachesSuggestion } from '#source/infrastructure/administrators';
import { lateCopyDay } from '#source/infrastructure/backups/late-copy';
import { treeNews } from '#source/infrastructure/email-news/tree-news';
import { logFailure } from '#source/infrastructure/failure-log';
import { isOwner } from '#source/infrastructure/owners';
import { readNotificationIds } from '#source/infrastructure/read-notifications';
import { successResponse } from '#source/infrastructure/responses';
import { storedFailures } from '#source/infrastructure/stored-failures';
import { isSentBy, storedSuggestions } from '#source/infrastructure/stored-suggestions';
import { isEmptySummary, weekSummary } from '#source/infrastructure/week-summary/week-summary';
import {
  NotificationKind,
  SuggestionEventKind,
  wireFields,
} from '#source/infrastructure/wire-format';

const MAXIMUM_NOTIFICATION_COUNT = 300;
const MOMENT_BASE_NUMBER = 36;
const kindsForReviewer = {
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
  const [suggestions, readIds, lateDay, failures] = await Promise.all([
    storedSuggestions(environment),
    readNotificationIds(environment, email),
    administrator != null && isOwnerProfile(administrator.profile)
      ? lateCopyDay(environment, new Date())
      : null,
    failureNotifications(environment, email),
  ]);
  const notifications = [
    lateDay == null ? [] : [backupNotification(lateDay)],
    failures,
    notificationsFor(suggestions, email, administrator),
  ].flat();
  return successResponse({
    notifications,
    now: new Date().toISOString(),
    readIds: [...readIds],
    weekSummary: isOwner(environment, email) ? await weekNews(environment, suggestions) : null,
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
  const forReviewer = visitor.isReviewer ? kindsForReviewer[kind] : null;
  return forReviewer ?? (visitor.isSender ? kindsForSender[kind] : null);
}

async function failureNotifications(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<StoredNotification>> {
  if (!isOwner(environment, email)) {
    return [];
  }
  const failures = await storedFailures(environment);
  return failures.map(({ device, firstAt, id, screen }) => ({
    authorName: '',
    createdAt: firstAt,
    id: `failure-${id}-${(instantOrNull(firstAt)?.getTime() ?? 0).toString(MOMENT_BASE_NUMBER)}`,
    kind: NotificationKind.FAILURE,
    message: device,
    subject: screen,
    suggestionId: '',
  }));
}

function notificationsOf(
  stored: StoredSuggestion,
  email: string,
  administrator: Administrator | null,
): ReadonlyArray<StoredNotification> {
  const { events, suggestion } = stored;
  const isReviewer =
    administrator?.permissions.canReview === true && reachesSuggestion(administrator, stored);
  const isSender = isSentBy(stored, email);
  const shared = {
    authorName: String(suggestion[wireFields.author]),
    subject: String(suggestion[wireFields.personName]),
    suggestionId: String(suggestion[wireFields.id]),
  };
  const received =
    isReviewer && !isSender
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
    const kind = eventKindOrNull(event, { isReviewer, isSender });
    const { createdAt, id, message } = event;
    return kind == null || event.email === email
      ? []
      : [{ ...shared, createdAt, id, kind, message }];
  });
  return [received, answers].flat();
}

async function weekNews(
  environment: Environment,
  suggestions: ReadonlyArray<StoredSuggestion>,
): Promise<WeekNews | null> {
  try {
    const tree = await treeNews(environment);
    const summary = await weekSummary(environment, { suggestions, tree });
    const { id, week } = summary;
    return isEmptySummary(summary) ? null : { createdAt: week.end.toISOString(), id };
  } catch (error) {
    logFailure(error);
    return null;
  }
}

type NotificationFields = { createdAt: string; id: string; kind: NotificationKind };

export type StoredNotification = JsonRecord & NotificationFields;

type Visitor = { isReviewer: boolean; isSender: boolean };

type WeekNews = { createdAt: string; id: string };

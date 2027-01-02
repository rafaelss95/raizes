import type {
  NotificationTarget,
  ShownNotification,
} from '#source/client/notifications/notification-store';
import { WindowName } from '#source/client/app/open-windows';
import { NotificationTime } from '#source/client/notifications/notification-store';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { notificationsTexts } from '#source/client/texts/notifications-texts';

export enum NewsSubject {
  ALERT = 'alert',
  DATE = 'date',
  DOCUMENT = 'document',
  FAILURE = 'failure',
  HYPOTHESIS = 'hypothesis',
  LEVELS = 'levels',
  PERSON = 'person',
  SUGGESTION = 'suggestion',
}

const subjects = new Map<string, NewsSubject>([
  [WindowName.ALERTS, NewsSubject.ALERT],
  [WindowName.DOCUMENT, NewsSubject.DOCUMENT],
  [WindowName.FAILURES, NewsSubject.FAILURE],
  [WindowName.HYPOTHESIS, NewsSubject.HYPOTHESIS],
  [WindowName.LEVEL_CHANGES, NewsSubject.LEVELS],
  [WindowName.SUGGESTIONS, NewsSubject.SUGGESTION],
  [WindowName.WEEK_SUMMARY, NewsSubject.DATE],
]);

export function newsRow(notification: ShownNotification, now: Date): NewsRow {
  const { createdAt, detail, id, isRead, target, time, title } = notification;
  const row = { createdAt, detail, id, isRead, target, title };
  switch (time) {
    case NotificationTime.MOMENT:
      return {
        ...row,
        moment: shortMomentText(createdAt, now) ?? '',
        subject: subjects.get(target?.name ?? '') ?? NewsSubject.PERSON,
      };
    case NotificationTime.TODAY:
      return { ...row, moment: notificationsTexts.today, subject: NewsSubject.DATE };
  }
}

export type NewsRow = {
  createdAt: string;
  detail: string;
  id: string;
  isRead: boolean;
  moment: string;
  subject: NewsSubject;
  target: NotificationTarget | null;
  title: string;
};

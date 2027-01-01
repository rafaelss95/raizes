import type { ShownNotification } from '#source/client/notifications/notification-store';
import { WindowName } from '#source/client/app/open-windows';
import { NotificationTime } from '#source/client/notifications/notification-store';
import { escapedHtml } from '#source/client/page/dom';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { notificationsTexts, readButtonText } from '#source/client/texts/notifications-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';

const ALERT_PATH =
  '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.500"/>';
const CALENDAR_PATH =
  '<rect height="15" rx="2" width="17" x="3.500" y="5"/><path d="M3.500 10h17M8 2.500v4M16 2.500v4"/>';
const CHECK_PATH = '<path d="M5 12.500l4.500 4.500L19 7.500"/>';
const DOCUMENT_PATH = '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>';
const FAILURE_PATH = '<path d="M12 4l9 16H3zM12 10v4.500M12 17.200v.1"/>';
const HYPOTHESIS_PATH =
  '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.600 10.800c.6.5 1 1.200 1.100 2.200h5c.1-1 .5-1.700 1.100-2.200A6 6 0 0 0 12 3z"/>';
const LEVELS_PATH = '<path d="M8 20V5M4 9l4-4 4 4M16 4v15M12 15l4 4 4-4"/>';
const PERSON_PATH =
  '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/>';
const SUGGESTION_PATH =
  '<path d="M4 20l1.100-4.300L16.300 4.500a2.200 2.200 0 0 1 3.200 3.200L8.300 18.900z"/><path d="M14.300 6.500l3.200 3.200"/>';
const UNREAD_PATH =
  '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3" fill="currentColor"/>';
const iconPaths = new Map<string, string>([
  [WindowName.ALERTS, ALERT_PATH],
  [WindowName.DOCUMENT, DOCUMENT_PATH],
  [WindowName.FAILURES, FAILURE_PATH],
  [WindowName.HYPOTHESIS, HYPOTHESIS_PATH],
  [WindowName.LEVEL_CHANGES, LEVELS_PATH],
  [WindowName.SUGGESTIONS, SUGGESTION_PATH],
  [WindowName.WEEK_SUMMARY, CALENDAR_PATH],
]);

export function notificationListHtml(
  notifications: ReadonlyArray<ShownNotification>,
  shownCount: number,
  now: Date,
): string {
  if (notifications.length === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.BELL,
      hint: notificationsTexts.emptyHint,
      title: notificationsTexts.empty,
    });
  }
  const items = notifications
    .slice(0, shownCount)
    .map((notification) => itemHtml(notification, now));
  const end =
    notifications.length > shownCount
      ? `<p class="sheet-message" data-element="notifications-end">${notificationsTexts.loading}</p>`
      : '';
  return `<ol class="notifications">${items.join('')}</ol>${end}`;
}

function iconHtml(path: string): string {
  return `<svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="18">${path}</svg>`;
}

function iconPath({ target }: ShownNotification): string {
  return (target == null ? null : iconPaths.get(target.name)) ?? PERSON_PATH;
}

function itemHtml(notification: ShownNotification, now: Date): string {
  const { createdAt, detail, id, isRead, target, title } = notification;
  const safeId = escapedHtml(id);
  const safeTitle = escapedHtml(title);
  const heading =
    target == null
      ? `<b class="notification-title">${safeTitle}</b>`
      : `<button class="notification-link" data-open-notification="${safeId}" type="button">${safeTitle}</button>`;
  const text =
    detail.length === 0 ? '' : `<p class="notification-detail">${escapedHtml(detail)}</p>`;
  const { moment, path } = momentLook(notification, now);
  const label = escapedHtml(readButtonText(isRead, title));
  return `<li class="notification" data-read="${String(isRead)}"><span class="notification-icon">${iconHtml(path)}</span><div class="notification-text">${heading}${text}<time class="notification-time" datetime="${escapedHtml(createdAt)}">${moment}</time></div><button aria-label="${label}" class="button button-icon notification-mark" data-mark="${safeId}" type="button">${iconHtml(isRead ? UNREAD_PATH : CHECK_PATH)}</button></li>`;
}

function momentLook(notification: ShownNotification, now: Date): MomentLook {
  const { createdAt, time } = notification;
  switch (time) {
    case NotificationTime.MOMENT:
      return { moment: shortMomentText(createdAt, now) ?? '', path: iconPath(notification) };
    case NotificationTime.TODAY:
      return { moment: notificationsTexts.today, path: CALENDAR_PATH };
  }
}

type MomentLook = { moment: string; path: string };

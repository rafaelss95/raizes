import { pageAction } from '#source/client/app/page-actions';
import { isGuest } from '#source/client/family/family-store';
import { dateNotices } from '#source/client/notifications/date-notices';
import { setDateNotices } from '#source/client/notifications/notification-store';

export function startTodayDates(): void {
  if (isGuest()) {
    return;
  }
  setDateNotices(dateNotices);
  pageAction('showNews')();
}

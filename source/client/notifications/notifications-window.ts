import { registerWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { isGuest } from '#source/client/family/family-store';
import { listenToMetDocuments } from '#source/client/family/met-documents';
import { showBell } from '#source/client/features/notifications/bell-place';
import {
  closeNews,
  forgetNews,
  openNews,
  readItem,
  refreshNews,
  seeNews,
  showNews,
  toggleNews,
} from '#source/client/notifications/bell-store';
import { ItemList, newIds } from '#source/client/notifications/known-items';
import { elementOf } from '#source/client/page/dom';
import { listenToMeetings } from '#source/client/tree/newcomers';

const REFRESH_TIME_IN_MILLISECONDS = 900_000;
const RETURN_TIME_IN_MILLISECONDS = 60_000;
const lastRefresh = { time: 0 };

export function startNotifications(): void {
  if (isGuest()) {
    return;
  }
  forgetNews();
  registerPageActions({ seeNews, showNews, toggleNotifications: toggleNews });
  registerWindow(WindowName.NOTIFICATIONS, { close: closeNews, open: openNews });
  listenToMetDocuments((id) => {
    if (newIds(ItemList.DOCUMENTS).has(id)) {
      readItem(ItemList.DOCUMENTS, id);
    }
  });
  listenToMeetings((id) => readItem(ItemList.PEOPLE, id));
  showBell(elementOf('bell', HTMLElement));
  document.addEventListener('visibilitychange', () => {
    if (isPageShown() && Date.now() - lastRefresh.time >= RETURN_TIME_IN_MILLISECONDS) {
      refresh();
    }
  });
  setInterval(() => {
    if (isPageShown()) {
      refresh();
    }
  }, REFRESH_TIME_IN_MILLISECONDS);
  refresh();
}

function isPageShown(): boolean {
  return document.visibilityState !== 'hidden';
}

function refresh(): void {
  lastRefresh.time = Date.now();
  refreshNews().catch(ignoreFailure);
}

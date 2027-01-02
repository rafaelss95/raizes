import type { NewsRow } from '#source/client/notifications/news-row';
import type { NotificationTarget } from '#source/client/notifications/notification-store';
import {
  closedWindow,
  openedWindow,
  openWindows,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { viewState } from '#source/client/app/view-state';
import { showAdminCounts } from '#source/client/controls/admin-menu';
import { ignoreFailure } from '#source/client/controls/elements';
import { setUnreadWindows } from '#source/client/controls/unread-windows';
import { meetLastDocument } from '#source/client/family/met-documents';
import { newDocuments } from '#source/client/family/new-items';
import { refreshEmailNews } from '#source/client/notifications/email-news';
import {
  ItemList,
  keepFirstVisit,
  knownMark,
  newIds,
  newMarks,
} from '#source/client/notifications/known-items';
import { newsRow } from '#source/client/notifications/news-row';
import {
  markAllRead,
  markRead,
  markSeen,
  PERSON_TARGET,
  refreshNotifications,
  shownNotifications,
  unreadCount,
  unreadTargets,
} from '#source/client/notifications/notification-store';
import { notificationsTexts } from '#source/client/texts/notifications-texts';
import { refreshTree } from '#source/client/tree-changes/changes-store';
import { meetPerson, setNewcomers } from '#source/client/tree/newcomers';

const startState: BellState = { rows: [], unreadCount: 0 };
const answers = { isHere: false };
export const bellStore = new Store<BellState>(startState);

export function closeNews(): void {
  closedWindow(WindowName.NOTIFICATIONS);
}

export function forgetNews(): void {
  answers.isHere = false;
  bellStore.change(startState);
}

export function openNews(): void {
  openedWindow(WindowName.NOTIFICATIONS);
  showNews();
  refreshNews().catch(ignoreFailure);
  refreshEmailNews().catch(ignoreFailure);
}

export function openRow({ id, isRead, target }: NewsRow): void {
  if (!isRead) {
    keep(markRead(id, true)).catch(ignoreFailure);
  }
  if (target != null) {
    openTarget(target);
  }
}

export function readEverything(): void {
  keep(markAllRead(newMarks())).catch(ignoreFailure);
}

export function readItem(list: ItemList, id: string): void {
  keep(markRead(knownMark(list, id), true)).catch(ignoreFailure);
}

export async function refreshNews(): Promise<void> {
  const [isLoaded, isTreeChanged] = await Promise.all([refreshNotifications(), refreshTree()]);
  const keeping = isLoaded ? keepFirstVisit() : null;
  const isFirstAnswer = !answers.isHere;
  answers.isHere = true;
  if (isLoaded || isTreeChanged || isFirstAnswer) {
    showNews();
  }
  if (keeping != null) {
    await keeping;
    meetPerson(viewState.selectedId ?? '');
    meetLastDocument();
  }
}

export function seeNews(name: string): void {
  keep(markSeen([name])).catch(ignoreFailure);
}

export function showNews(): void {
  const isOpen = openWindows().has(WindowName.NOTIFICATIONS);
  const now = new Date();
  setUnreadWindows(unreadTargets());
  showAdminCounts();
  bellStore.change({
    rows: isOpen ? shownNotifications().map((notification) => newsRow(notification, now)) : [],
    unreadCount: answers.isHere ? unreadCount() : 0,
  });
  setNewcomers(newIds(ItemList.PEOPLE));
  newDocuments.keep(newIds(ItemList.DOCUMENTS));
}

export function toggleNews(): void {
  if (openWindows().has(WindowName.NOTIFICATIONS)) {
    closeNews();
  } else {
    openNews();
  }
}

export function turnMark({ id, isRead }: NewsRow): void {
  keep(markRead(id, !isRead)).catch(ignoreFailure);
}

async function keep(change: Promise<boolean>): Promise<void> {
  showNews();
  const isSaved = await change;
  if (!isSaved) {
    showNews();
    pageAction('showToast')(notificationsTexts.readFailure);
  }
}

function openTarget({ name, value }: NotificationTarget): void {
  closeNews();
  if (name === PERSON_TARGET) {
    pageAction('openPerson')(value);
  } else {
    showWindow(name, value);
  }
}

type BellState = { rows: ReadonlyArray<NewsRow>; unreadCount: number };

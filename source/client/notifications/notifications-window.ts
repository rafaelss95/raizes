import type { NotificationTarget } from '#source/client/notifications/notification-store';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { showAdminCounts } from '#source/client/controls/admin-menu';
import { ignoreFailure, isInside } from '#source/client/controls/elements';
import { setUnreadWindows } from '#source/client/controls/unread-windows';
import { isGuest } from '#source/client/family/family-store';
import { listenToMetDocuments, meetLastDocument } from '#source/client/family/met-documents';
import { newDocuments } from '#source/client/family/new-items';
import { refreshEmailNews, startEmailNews } from '#source/client/notifications/email-news';
import {
  ItemList,
  keepFirstVisit,
  knownMark,
  newIds,
  newMarks,
} from '#source/client/notifications/known-items';
import {
  markAllRead,
  markRead,
  markSeen,
  refreshNotifications,
  shownNotifications,
  unreadCount,
  unreadTargets,
} from '#source/client/notifications/notification-store';
import { notificationListHtml } from '#source/client/notifications/notifications-markup';
import { elementOf } from '#source/client/page/dom';
import { unreadBadgeText } from '#source/client/texts/controls-texts';
import { bellText, notificationsTexts } from '#source/client/texts/notifications-texts';
import { refreshTree } from '#source/client/tree-changes/changes-store';
import { listenToMeetings, meetPerson, setNewcomers } from '#source/client/tree/newcomers';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/windows/sheet';

const PAGE_LENGTH = 30;
const REFRESH_TIME_IN_MILLISECONDS = 900_000;
const RETURN_TIME_IN_MILLISECONDS = 60_000;
const sheet = { element: 'notifications-panel', name: WindowName.NOTIFICATIONS };
const screen: NotificationsScreen = {
  isAnswered: false,
  observer: null,
  refreshedAt: 0,
  shownCount: PAGE_LENGTH,
};

export function startNotifications(): void {
  if (isGuest()) {
    return;
  }
  screen.isAnswered = false;
  registerPageActions({ seeNews, showNews: showChanges, toggleNotifications });
  startSheet(sheet, openNotifications);
  startEmailNews();
  listenToMetDocuments(readDocument);
  listenToMeetings((id) => {
    keep(markRead(knownMark(ItemList.PEOPLE, id), true)).catch(ignoreFailure);
  });
  elementOf(sheet.element, HTMLElement).addEventListener('close', () => showExpanded(false));
  document.addEventListener('pointerdown', (event) => {
    if (!isInside(elementOf('bell', HTMLElement), event)) {
      closeSheet(sheet);
    }
  });
  elementOf('notifications-read-all', HTMLElement).addEventListener('click', () => {
    keep(markAllRead(newMarks())).catch(ignoreFailure);
  });
  bodyElement().addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null) {
      pressButton(button);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (isPageShown() && Date.now() - screen.refreshedAt >= RETURN_TIME_IN_MILLISECONDS) {
      refresh().catch(ignoreFailure);
    }
  });
  setInterval(() => {
    if (isPageShown()) {
      refresh().catch(ignoreFailure);
    }
  }, REFRESH_TIME_IN_MILLISECONDS);
  refresh().catch(ignoreFailure);
}

function bodyElement(): HTMLElement {
  return elementOf('notifications-body', HTMLElement);
}

function drawList(): void {
  const body = bodyElement();
  const { scrollTop } = body;
  body.innerHTML = notificationListHtml(shownNotifications(), screen.shownCount, new Date());
  body.scrollTop = scrollTop;
  const end = body.querySelector('[data-element="notifications-end"]');
  if (end != null) {
    screen.observer ??= endObserver(body);
    screen.observer.observe(end);
  }
}

function endObserver(root: HTMLElement): IntersectionObserver {
  return new IntersectionObserver(
    (appearances) => {
      if (appearances.some(({ isIntersecting }) => isIntersecting)) {
        screen.shownCount += PAGE_LENGTH;
        drawList();
      }
    },
    { root },
  );
}

function isPageShown(): boolean {
  return document.visibilityState !== 'hidden';
}

async function keep(change: Promise<boolean>): Promise<void> {
  showChanges();
  const isSaved = await change;
  if (!isSaved) {
    showChanges();
    pageAction('showToast')(notificationsTexts.readFailure);
  }
}

function openNotifications(): void {
  screen.shownCount = PAGE_LENGTH;
  drawList();
  showSheet(sheet);
  showExpanded(true);
  refresh().catch(ignoreFailure);
  refreshEmailNews().catch(ignoreFailure);
}

function openTarget({ name, value }: NotificationTarget): void {
  closeSheet(sheet);
  if (name === 'person') {
    pageAction('openPerson')(value);
  } else {
    showWindow(name, value);
  }
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { mark, openNotification } = dataset;
  const pressed = shownNotifications().find(({ id }) => id === (mark ?? openNotification));
  if (pressed == null) {
    return;
  }
  const { id, isRead, target } = pressed;
  if (mark != null) {
    keep(markRead(id, !isRead)).catch(ignoreFailure);
    bodyElement()
      .querySelector<HTMLElement>(`[data-mark="${CSS.escape(id)}"]`)
      ?.focus({ preventScroll: true });
    return;
  }
  if (!isRead) {
    keep(markRead(id, true)).catch(ignoreFailure);
  }
  if (target != null) {
    openTarget(target);
  }
}

async function refresh(): Promise<void> {
  screen.refreshedAt = Date.now();
  const [isLoaded, isTreeChanged] = await Promise.all([refreshNotifications(), refreshTree()]);
  const keeping = isLoaded ? keepFirstVisit() : null;
  const isFirstAnswer = !screen.isAnswered;
  screen.isAnswered = true;
  if (isLoaded || isTreeChanged || isFirstAnswer) {
    showChanges();
  }
  if (keeping != null) {
    await keeping;
    meetPerson(viewState.selectedId ?? '');
    meetLastDocument();
  }
}

function readDocument(id: string): void {
  if (newIds(ItemList.DOCUMENTS).has(id)) {
    keep(markRead(knownMark(ItemList.DOCUMENTS, id), true)).catch(ignoreFailure);
  }
}

function seeNews(name: string): void {
  keep(markSeen([name])).catch(ignoreFailure);
}

function showBell(): void {
  setUnreadWindows(unreadTargets());
  showAdminCounts();
  const count = screen.isAnswered ? unreadCount() : 0;
  const badge = elementOf('notifications-badge', HTMLElement);
  const button = elementOf('notifications-button', HTMLElement);
  badge.hidden = count === 0;
  badge.textContent = unreadBadgeText(count);
  button.dataset.label = bellText(count);
  button.setAttribute('aria-label', bellText(count));
  elementOf('notifications-read-all', HTMLElement).hidden = count === 0;
}

function showExpanded(isOpen: boolean): void {
  elementOf('notifications-button', HTMLElement).setAttribute('aria-expanded', String(isOpen));
}

function showChanges(): void {
  showBell();
  setNewcomers(newIds(ItemList.PEOPLE));
  newDocuments.keep(newIds(ItemList.DOCUMENTS));
  if (isSheetOpen(sheet)) {
    drawList();
  }
}

function toggleNotifications(): void {
  if (isSheetOpen(sheet)) {
    closeSheet(sheet);
  } else {
    openNotifications();
  }
}

type NotificationsScreen = {
  isAnswered: boolean;
  observer: IntersectionObserver | null;
  refreshedAt: number;
  shownCount: number;
};

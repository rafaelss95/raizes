import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { FamilyUpdate } from '#source/client/family/family-types';
import type { ServerNotification } from '#source/client/notifications/notifications-client';
import { WindowName } from '#source/client/app/open-windows';
import { currentViewerId } from '#source/client/app/viewer';
import { family } from '#source/client/family/family-store';
import {
  loadNotifications,
  saveAllRead,
  saveRead,
} from '#source/client/notifications/notifications-client';
import { notificationTitle } from '#source/client/texts/notifications-texts';

const DETAIL_SEPARATOR = ': ';
const RECENT_TIME_IN_MILLISECONDS = 90_000;
const PERSON_TARGET = 'person';
const state: NotificationState = {
  fromServer: [],
  lastSave: Promise.resolve(true),
  readIds: new Set(),
  recent: new Map(),
  saving: new Map(),
};

export function markAllRead(): Promise<boolean> {
  const ids = shownNotifications().map(({ id }) => id);
  return keepChange(ids, true, () => saveAllRead(ids));
}

export function markRead(id: string, isNowRead: boolean): Promise<boolean> {
  return keepChange([id], isNowRead, () => saveRead(id, isNowRead));
}

export async function refreshNotifications(): Promise<boolean> {
  const loaded = await loadNotifications();
  if (loaded == null) {
    return false;
  }
  state.fromServer = loaded.notifications;
  state.readIds = new Set(loaded.readIds);
  return true;
}

export function shownNotifications(): ReadonlyArray<ShownNotification> {
  const viewerId = currentViewerId();
  const updates = (family().updates ?? []).filter(
    ({ authorId }) => authorId == null || authorId !== viewerId,
  );
  return [
    updates.map((update) => fromUpdate(update)),
    state.fromServer.map((notification) => fromSuggestion(notification)),
  ]
    .flat()
    .toSorted((one, other) => momentOf(other) - momentOf(one));
}

export function unreadCount(): number {
  return shownNotifications().filter((notification) => !notification.isRead).length;
}

function fromSuggestion(notification: ServerNotification): ShownNotification {
  const { authorName, createdAt, id, kind, message, subject, suggestionId } = notification;
  const detail = [subject, message].filter((part) => part.length > 0).join(DETAIL_SEPARATOR);
  return {
    createdAt,
    detail,
    id,
    isRead: isRead(id),
    target: { name: WindowName.SUGGESTIONS, value: suggestionId },
    title: notificationTitle(kind, authorName),
  };
}

function fromUpdate(update: FamilyUpdate): ShownNotification {
  const { createdAt, detail = '', id, title } = update;
  return { createdAt, detail, id, isRead: isRead(id), target: targetOf(update), title };
}

function isRead(id: string): boolean {
  const saving = state.saving.get(id);
  if (saving != null) {
    return saving.isRead;
  }
  const recent = state.recent.get(id);
  return recent != null && Date.now() - recent.markedAt < RECENT_TIME_IN_MILLISECONDS
    ? recent.isRead
    : state.readIds.has(id);
}

async function keepChange(
  ids: ReadonlyArray<string>,
  isNowRead: boolean,
  save: () => Promise<boolean>,
): Promise<boolean> {
  const mark = { isRead: isNowRead, markedAt: Date.now() };
  for (const id of ids) {
    state.saving.set(id, mark);
  }
  state.lastSave = saveAfter(state.lastSave, save);
  const isSaved = await state.lastSave;
  for (const id of ids.filter((savedId) => state.saving.get(savedId) === mark)) {
    state.saving.delete(id);
  }
  if (!isSaved) {
    return false;
  }
  const readIds = new Set(state.readIds);
  for (const id of ids) {
    state.recent.set(id, mark);
    if (isNowRead) {
      readIds.add(id);
    } else {
      readIds.delete(id);
    }
  }
  state.readIds = readIds;
  return true;
}

function momentOf({ createdAt }: ShownNotification): number {
  return instantOrNull(createdAt)?.getTime() ?? 0;
}

async function saveAfter(
  lastSave: Promise<boolean>,
  save: () => Promise<boolean>,
): Promise<boolean> {
  await lastSave;
  return save();
}

function targetOf({ documentId, hypothesisId, personId }: FamilyUpdate): NotificationTarget | null {
  if (documentId != null) {
    return { name: WindowName.DOCUMENT, value: documentId };
  } else if (hypothesisId != null) {
    return { name: WindowName.HYPOTHESIS, value: hypothesisId };
  }
  return personId == null ? null : { name: PERSON_TARGET, value: personId };
}

type NotificationState = {
  fromServer: ReadonlyArray<ServerNotification>;
  lastSave: Promise<boolean>;
  readIds: ReadonlySet<string>;
  recent: Map<string, RecentMark>;
  saving: Map<string, RecentMark>;
};

export type NotificationTarget = { name: WindowName | typeof PERSON_TARGET; value: string };

type RecentMark = { isRead: boolean; markedAt: number };

export type ShownNotification = {
  createdAt: string;
  detail: string;
  id: string;
  isRead: boolean;
  target: NotificationTarget | null;
  title: string;
};

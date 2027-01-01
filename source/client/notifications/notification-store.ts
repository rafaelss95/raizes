import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { FamilyUpdate } from '#source/client/family/family-types';
import type { DateNotice } from '#source/client/notifications/date-notices';
import type {
  AlertNews,
  ServerNotification,
  WeekNews,
} from '#source/client/notifications/notifications-client';
import { actingScope, currentProfile } from '#source/client/access/access-role';
import { WindowName } from '#source/client/app/open-windows';
import { currentViewerId } from '#source/client/app/viewer';
import { brazilianDayKey } from '#source/client/family-dates/brazilian-day';
import { family, findPerson } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { levelSteps } from '#source/client/family/level-moves';
import { stepWords } from '#source/client/family/level-step-words';
import { isOfBranches } from '#source/client/family/person-scope';
import { updatePeople } from '#source/client/family/update-people';
import { shownLevelChanges } from '#source/client/levels/shown-level-changes';
import {
  loadNotifications,
  saveAllRead,
  saveRead,
} from '#source/client/notifications/notifications-client';
import { screenText } from '#source/client/texts/failures-texts';
import {
  notificationsTexts,
  notificationTitle,
  treeAlertsText,
} from '#source/client/texts/notifications-texts';
import { TREE_CHANGE_UPDATE_PREFIX } from '#source/client/tree-changes/changed-family';
import { isOwnerProfile } from '#source/infrastructure/access-profile';
import { NotificationKind } from '#source/infrastructure/wire-format';

export enum NotificationTime {
  MOMENT = 'moment',
  TODAY = 'today',
}

const DETAIL_SEPARATOR = ': ';
const RECENT_TIME_IN_MILLISECONDS = 90_000;
export const PERSON_TARGET = 'person';
const serverTargetNames = {
  [NotificationKind.ADDED]: WindowName.SUGGESTIONS,
  [NotificationKind.APPROVED]: WindowName.SUGGESTIONS,
  [NotificationKind.BACKUP]: WindowName.BACKUPS,
  [NotificationKind.FAILURE]: WindowName.FAILURES,
  [NotificationKind.QUESTION]: WindowName.SUGGESTIONS,
  [NotificationKind.REFUSED]: WindowName.SUGGESTIONS,
  [NotificationKind.REPLY]: WindowName.SUGGESTIONS,
  [NotificationKind.SUGGESTION]: WindowName.SUGGESTIONS,
} satisfies Record<NotificationKind, WindowName>;
const state: NotificationState = {
  alertNews: [],
  clockDifference: null,
  dateNotices: () => [],
  fromServer: [],
  lastLoad: 0,
  lastMoment: 0,
  loadCount: 0,
  loading: null,
  markCount: 0,
  readIds: new Set(),
  recent: new Map(),
  saving: new Map(),
  week: null,
};

export function earlierNewsIds(): ReadonlyArray<string> {
  const sentIds = new Set(state.fromServer.map(({ id }) => id));
  return shownNotifications().flatMap(({ id }) => (sentIds.has(id) ? [] : [id]));
}

export function hasReadMark(prefix: string): boolean {
  return [...state.readIds].some((id) => id.startsWith(prefix));
}

export function markAllRead(otherMarks: ReadonlyArray<string>): Promise<boolean> {
  return markListRead([shownNotifications().map(({ id }) => id), otherMarks].flat());
}

export function markListRead(ids: ReadonlyArray<string>): Promise<boolean> {
  return keepChange(ids, true, (markedAt) => saveAllRead(ids, markedAt));
}

export function markRead(id: string, isNowRead: boolean): Promise<boolean> {
  return keepChange([id], isNowRead, (markedAt) => saveRead(id, isNowRead, markedAt));
}

export async function refreshNotifications(): Promise<boolean> {
  const loading = loadedFromServer();
  state.loading = loading;
  const isLoaded = await loading;
  if (state.loading === loading) {
    state.loading = null;
  }
  return isLoaded;
}

async function loadedFromServer(): Promise<boolean> {
  state.loadCount += 1;
  const order = state.loadCount;
  const loaded = await loadNotifications();
  if (loaded == null) {
    return false;
  }
  if (order < state.lastLoad) {
    return true;
  }
  state.lastLoad = order;
  const serverTime = instantOrNull(loaded.now)?.getTime();
  state.clockDifference = serverTime == null ? 0 : serverTime - Date.now();
  state.alertNews = loaded.treeAlerts;
  state.fromServer = loaded.notifications;
  state.readIds = new Set(loaded.readIds);
  state.week = loaded.week;
  return true;
}

export function setDateNotices(dateNotices: DateNotices): void {
  state.dateNotices = dateNotices;
}

export function shownNotifications(): ReadonlyArray<ShownNotification> {
  const viewerId = currentViewerId();
  const updates = (family().updates ?? []).filter(
    (update) => (update.authorId == null || update.authorId !== viewerId) && isHeardChange(update),
  );
  const now = new Date();
  const dates = state.dateNotices(now).filter(({ people }) => isNearViewer(people));
  const news = [
    updates.map((update) => fromUpdate(update)),
    state.alertNews.map((alert) => fromAlerts(alert)),
    state.fromServer.map((notification) => fromSuggestion(notification)),
    state.week == null ? [] : [fromWeek(state.week)],
  ]
    .flat()
    .toSorted((one, other) => momentOf(other) - momentOf(one));
  return [dates.map((notice) => fromDate(notice, now)), news].flat();
}

export function markSeen(names: ReadonlyArray<string>): Promise<boolean> {
  const ids = unreadFor(names).map(({ id }) => id);
  return ids.length === 0 ? Promise.resolve(true) : markListRead(ids);
}

export function unreadTargets(): ReadonlyArray<string> {
  return shownNotifications().flatMap(({ isRead: isSeen, target }) =>
    isSeen || target == null ? [] : [target.name],
  );
}

export function unreadCount(): number {
  return shownNotifications().filter((notification) => !notification.isRead).length;
}

function fromAlerts({ count, createdAt, id, title }: AlertNews): ShownNotification {
  return {
    createdAt,
    detail: '',
    id,
    isRead: isRead(id),
    target: { name: WindowName.ALERTS, value: '' },
    time: NotificationTime.MOMENT,
    title: count === 1 ? title : treeAlertsText(count),
  };
}

function unreadFor(names: ReadonlyArray<string>): ReadonlyArray<ShownNotification> {
  return shownNotifications().filter(
    ({ isRead: isSeen, target }) => !isSeen && target != null && names.includes(target.name),
  );
}

function fromDate({ detail, id, people, title }: DateNotice, now: Date): ShownNotification {
  return {
    createdAt: brazilianDayKey(now),
    detail,
    id,
    isRead: isRead(id),
    target: { name: PERSON_TARGET, value: people.at(0) ?? '' },
    time: NotificationTime.TODAY,
    title,
  };
}

function fromSuggestion(notification: ServerNotification): ShownNotification {
  const { authorName, createdAt, id, kind, message, subject, suggestionId } = notification;
  const isFailure = kind === NotificationKind.FAILURE;
  const detail = [isFailure ? screenText(subject) : subject, message]
    .filter((part) => part.length > 0)
    .join(DETAIL_SEPARATOR);
  return {
    createdAt,
    detail,
    id,
    isRead: isRead(id),
    target: { name: serverTargetNames[kind], value: suggestionId },
    time: NotificationTime.MOMENT,
    title: notificationTitle(kind, authorName),
  };
}

function detailOf({ createdAt, detail = '', id, subject }: FamilyUpdate): string {
  const person = findPerson(subject?.id ?? null);
  if (!id.startsWith(TREE_CHANGE_UPDATE_PREFIX) || person == null) {
    return detail;
  }
  const changes = shownLevelChanges().filter(
    (change) => change.childId === person.id && change.createdAt === createdAt,
  );
  return [detail, levelSteps(changes).map((step) => stepWords(person, step))].flat().join('. ');
}

function fromUpdate(update: FamilyUpdate): ShownNotification {
  const { createdAt, id, title } = update;
  return {
    createdAt,
    detail: detailOf(update),
    id,
    isRead: isRead(id),
    target: targetOf(update),
    time: NotificationTime.MOMENT,
    title,
  };
}

function fromWeek({ createdAt, id }: WeekNews): ShownNotification {
  return {
    createdAt,
    detail: notificationsTexts.weekSummaryDetail,
    id,
    isRead: isRead(id),
    target: { name: WindowName.WEEK_SUMMARY, value: '' },
    time: NotificationTime.MOMENT,
    title: notificationsTexts.weekSummary,
  };
}

export function isRead(id: string): boolean {
  const saving = state.saving.get(id);
  if (saving != null) {
    return saving.isRead;
  }
  const recent = state.recent.get(id);
  return recent != null && Date.now() - recent.savedAt < RECENT_TIME_IN_MILLISECONDS
    ? recent.isRead
    : state.readIds.has(id);
}

function isHeardChange({ id, subject }: FamilyUpdate): boolean {
  return (
    !id.startsWith(TREE_CHANGE_UPDATE_PREFIX) ||
    subject == null ||
    isNearViewer(updatePeople(family())(subject))
  );
}

function isNearViewer(people: ReadonlyArray<string>): boolean {
  if (isOwnerProfile(currentProfile())) {
    return true;
  }
  const scopeBranches = actingScope();
  return people.some((personId) => isOfBranches(personId, scopeBranches));
}

function isLatest(id: string, { order }: Mark): boolean {
  return order > (state.recent.get(id)?.order ?? 0);
}

async function keepChange(
  ids: ReadonlyArray<string>,
  isNowRead: boolean,
  save: (markedAt: string) => Promise<boolean>,
): Promise<boolean> {
  state.markCount += 1;
  const mark = { isRead: isNowRead, order: state.markCount };
  for (const id of ids) {
    state.saving.set(id, mark);
  }
  if (state.clockDifference == null) {
    await (state.loading ?? refreshNotifications());
  }
  const isSaved = state.clockDifference != null && (await save(nextMoment()));
  for (const id of ids.filter((savedId) => state.saving.get(savedId) === mark)) {
    state.saving.delete(id);
  }
  if (!isSaved) {
    return false;
  }
  const readIds = new Set(state.readIds);
  const savedAt = Date.now();
  for (const id of ids.filter((savedId) => isLatest(savedId, mark))) {
    state.recent.set(id, { ...mark, savedAt });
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

function nextMoment(): string {
  state.lastMoment = Math.max(Date.now() + (state.clockDifference ?? 0), state.lastMoment + 1);
  return new Date(state.lastMoment).toISOString();
}

export function targetOf({ subject }: FamilyUpdate): NotificationTarget | null {
  switch (subject?.kind) {
    case SubjectKind.DOCUMENT:
      return { name: WindowName.DOCUMENT, value: subject.id };
    case SubjectKind.HYPOTHESIS:
      return { name: WindowName.HYPOTHESIS, value: subject.id };
    case SubjectKind.LEVELS:
      return { name: WindowName.LEVEL_CHANGES, value: '' };
    case SubjectKind.PERSON:
      return { name: PERSON_TARGET, value: subject.id };
    case undefined:
      return null;
  }
}

type DateNotices = (now: Date) => ReadonlyArray<DateNotice>;

type Mark = { isRead: boolean; order: number };

type NotificationState = {
  alertNews: ReadonlyArray<AlertNews>;
  clockDifference: number | null;
  dateNotices: DateNotices;
  fromServer: ReadonlyArray<ServerNotification>;
  lastLoad: number;
  lastMoment: number;
  loadCount: number;
  loading: Promise<boolean> | null;
  markCount: number;
  readIds: ReadonlySet<string>;
  recent: Map<string, SavedMark>;
  saving: Map<string, Mark>;
  week: WeekNews | null;
};

export type NotificationTarget = { name: WindowName | typeof PERSON_TARGET; value: string };

type SavedMark = { isRead: boolean; order: number; savedAt: number };

export type ShownNotification = {
  createdAt: string;
  detail: string;
  id: string;
  isRead: boolean;
  target: NotificationTarget | null;
  time: NotificationTime;
  title: string;
};

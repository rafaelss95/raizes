import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Recollection } from '#source/client/recollections/recollections';
import type { GivenReply, Replies } from '#source/client/recollections/replies-client';
import { dayKey } from '#source/client/controls/day-key';
import { recollectionsFor } from '#source/client/recollections/recollections';
import { RecollectionReply } from '#source/infrastructure/wire-format';

const DAILY_COUNT = 3;
const DAYS_AFTER_LATER = 7;

export function canAskAnother({ given }: Replies, now: Date): boolean {
  const todayReplies = given.filter(
    ({ createdAt, kind }) => kind !== RecollectionReply.LATER && isSameDay(createdAt, now),
  );
  return todayReplies.length < DAILY_COUNT;
}

export function canOffer({ given }: Replies, now: Date): boolean {
  const pauseStart = new Date(now);
  pauseStart.setDate(now.getDate() - DAYS_AFTER_LATER);
  return given.every((reply) => !isResting(reply, pauseStart, now));
}

export function nextRecollection(
  viewerId: string,
  { closedIds }: Replies,
  now: Date,
): Recollection | null {
  return recollectionsFor(viewerId, now).find(({ id }) => !closedIds.includes(id)) ?? null;
}

function isResting({ createdAt, kind }: GivenReply, pauseStart: Date, now: Date): boolean {
  const moment = instantOrNull(createdAt);
  const isPostponed = kind === RecollectionReply.LATER;
  return isPostponed ? moment != null && moment >= pauseStart : isSameDay(createdAt, now);
}

function isSameDay(createdAt: string, now: Date): boolean {
  const moment = instantOrNull(createdAt);
  return moment != null && dayKey(moment) === dayKey(now);
}

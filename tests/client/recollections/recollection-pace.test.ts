import { expect, test } from 'vitest';
import type { Replies } from '#source/client/recollections/replies-client';
import { setFamily } from '#source/client/family/family-store';
import {
  canAskAnother,
  canOffer,
  nextRecollection,
} from '#source/client/recollections/recollection-pace';
import { RecollectionReply } from '#source/infrastructure/wire-format';
import { recollectionFamily } from '#tests/support/recollection-family';

const NOW = new Date('2026-12-31T12:00:00');

function repliesOf(kind: RecollectionReply, ...days: ReadonlyArray<string>): Replies {
  const given = days.map((day) => ({
    createdAt: new Date(`2026-12-${day}T09:00:00`).toISOString(),
    kind,
  }));
  return { closedIds: [], given };
}

test('asks up to three questions a day', () => {
  expect(canAskAnother(repliesOf(RecollectionReply.UNKNOWN, '31', '31'), NOW)).toBe(true);
  expect(canAskAnother(repliesOf(RecollectionReply.ANSWERED, '31', '31', '31'), NOW)).toBe(false);
  expect(canAskAnother(repliesOf(RecollectionReply.LATER, '31', '31', '31'), NOW)).toBe(true);
});

test('offers a question once a day, and rests a week after a no', () => {
  expect(canOffer(repliesOf(RecollectionReply.ANSWERED, '30'), NOW)).toBe(true);
  expect(canOffer(repliesOf(RecollectionReply.ANSWERED, '31'), NOW)).toBe(false);
  expect(canOffer(repliesOf(RecollectionReply.LATER, '26'), NOW)).toBe(false);
  expect(canOffer(repliesOf(RecollectionReply.LATER, '20'), NOW)).toBe(true);
});

test('skips the questions that are closed', () => {
  setFamily(recollectionFamily());
  const replies = { closedIds: ['birthday:mother'], given: [] };
  expect(nextRecollection('viewer', replies, NOW)?.id).toBe('parents:grandfather');
});

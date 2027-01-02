import { expect, test } from 'vitest';
import { InquiryStepKind } from '#source/client/family/family-types';
import {
  daysSince,
  InquiryStatus,
  inquiryStatus,
  isPending,
} from '#source/client/journal/inquiry-status';
import { inquiryOf } from '#tests/support/journal-entries';

const DAYS_WAITED = 9;
const sent = { date: '2026-03-01', kind: InquiryStepKind.SENT };

test('reads the status from the last step', () => {
  expect(inquiryStatus(inquiryOf([]))).toBe(InquiryStatus.IDEA);
  expect(inquiryStatus(inquiryOf([sent]))).toBe(InquiryStatus.WAITING);
  const refused = inquiryOf([sent, { date: '2026-03-02', kind: InquiryStepKind.REFUSED }]);
  expect(inquiryStatus(refused)).toBe(InquiryStatus.CLOSED);
  expect(isPending(refused)).toBe(false);
  const answered = inquiryOf([sent, { date: '2026-03-02', kind: InquiryStepKind.ANSWERED }]);
  expect(inquiryStatus(answered)).toBe(InquiryStatus.ANSWER);
  expect(isPending(answered)).toBe(true);
});

test('counts whole days and never a negative one', () => {
  const now = new Date('2026-03-10T12:00:00Z');
  expect(daysSince('2026-03-10', now)).toBe(0);
  expect(daysSince('2026-03-01', now)).toBe(DAYS_WAITED);
  expect(daysSince('2026-03-12', now)).toBe(0);
});

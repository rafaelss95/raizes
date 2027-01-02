import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Inquiry } from '#source/client/family/family-types';
import { InquiryStepKind } from '#source/client/family/family-types';

export enum InquiryStatus {
  ANSWER = 'answer',
  CLOSED = 'closed',
  IDEA = 'idea',
  WAITING = 'waiting',
}

export const inquiryStatuses = [
  InquiryStatus.ANSWER,
  InquiryStatus.WAITING,
  InquiryStatus.IDEA,
  InquiryStatus.CLOSED,
] as const;
const DAY_IN_MILLISECONDS = 86_400_000;
const statusOfStep = {
  [InquiryStepKind.ANSWERED]: InquiryStatus.ANSWER,
  [InquiryStepKind.FOUND]: InquiryStatus.CLOSED,
  [InquiryStepKind.NOT_FOUND]: InquiryStatus.CLOSED,
  [InquiryStepKind.RECEIVED]: InquiryStatus.WAITING,
  [InquiryStepKind.REFUSED]: InquiryStatus.CLOSED,
  [InquiryStepKind.RETURNED]: InquiryStatus.CLOSED,
  [InquiryStepKind.SENT]: InquiryStatus.WAITING,
} satisfies Record<InquiryStepKind, InquiryStatus>;
const closedStatuses = new Set([InquiryStatus.CLOSED]);
const pendingStatuses = new Set([InquiryStatus.ANSWER, InquiryStatus.WAITING]);

export function daysSince(date: string, now: Date): number {
  const start = instantOrNull(`${date}T00:00:00Z`)?.getTime() ?? 0;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((today - start) / DAY_IN_MILLISECONDS));
}

export function inquiryStatus({ steps }: Inquiry): InquiryStatus {
  const last = steps.at(-1);
  return last == null ? InquiryStatus.IDEA : statusOfStep[last.kind];
}

export function isClosed(inquiry: Inquiry): boolean {
  return closedStatuses.has(inquiryStatus(inquiry));
}

export function isPending(inquiry: Inquiry): boolean {
  return pendingStatuses.has(inquiryStatus(inquiry));
}

export function pendingCount(journal: PendingInquiries | null): number {
  return (journal?.inquiries ?? []).filter((inquiry) => isPending(inquiry)).length;
}

type PendingInquiries = { inquiries: ReadonlyArray<Inquiry> };

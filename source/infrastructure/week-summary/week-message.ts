import type { LetterDelivery } from '#source/infrastructure/email-news/letter';
import type { MailMessage } from '#source/infrastructure/email-news/mail-message';
import type { WeekNotice } from '#source/infrastructure/week-summary/week-notices';
import type {
  WaitingSuggestion,
  WeekSummary,
} from '#source/infrastructure/week-summary/week-summary';
import { approvedWaitingText, copy, newSuggestionText, privateNoticesText } from '#source/copy';
import { letterMessage } from '#source/infrastructure/email-news/letter';
import { titledLines } from '#source/infrastructure/email-news/titled-lines';
import { WEEK_SUMMARY_SEARCH } from '#source/infrastructure/wire-format';

export function weekMessage(
  { added, broken, strange, waiting }: WeekSummary,
  delivery: LetterDelivery,
): MailMessage {
  const { weekSummary } = copy;
  const { greeting, reason, subject } = weekSummary;
  const sections = [
    { lines: waitingLines(waiting), title: weekSummary.waiting },
    { lines: noticeLines(broken), title: weekSummary.broken },
    { lines: noticeLines(strange), title: weekSummary.strange },
    { lines: titledLines(added), title: weekSummary.added },
  ];
  return letterMessage(
    { greeting, reason, search: WEEK_SUMMARY_SEARCH, sections, subject },
    delivery,
  );
}

function noticeLines(notices: ReadonlyArray<WeekNotice>): ReadonlyArray<string> {
  const shown = notices.map(({ isPrivate, lastAt, title }) => ({
    createdAt: lastAt,
    title: isPrivate ? null : title,
  }));
  return titledLines(shown, privateNoticesText);
}

function waitingLines(waiting: ReadonlyArray<WaitingSuggestion>): ReadonlyArray<string> {
  const approvedCount = waiting.filter(({ isApproved }) => isApproved).length;
  const pendingCount = waiting.length - approvedCount;
  return [
    pendingCount === 0 ? [] : [newSuggestionText(pendingCount)],
    approvedCount === 0 ? [] : [approvedWaitingText(approvedCount)],
  ].flat();
}

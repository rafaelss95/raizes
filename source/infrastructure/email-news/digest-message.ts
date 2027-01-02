import type { Digest } from '#source/infrastructure/email-news/digest';
import type { LetterDelivery } from '#source/infrastructure/email-news/letter';
import type { MailMessage } from '#source/infrastructure/email-news/mail-message';
import type { StoredNotification } from '#source/infrastructure/notifications';
import {
  addedSuggestionText,
  approvedSuggestionText,
  copy,
  newSuggestionText,
  questionText,
  refusedSuggestionText,
  replyText,
} from '#source/copy';
import { letterMessage } from '#source/infrastructure/email-news/letter';
import { titledLines } from '#source/infrastructure/email-news/titled-lines';
import { NotificationKind } from '#source/infrastructure/wire-format';

const suggestionTexts: ReadonlyMap<NotificationKind, (count: number) => string> = new Map([
  [NotificationKind.ADDED, addedSuggestionText],
  [NotificationKind.APPROVED, approvedSuggestionText],
  [NotificationKind.QUESTION, questionText],
  [NotificationKind.REFUSED, refusedSuggestionText],
  [NotificationKind.REPLY, replyText],
  [NotificationKind.SUGGESTION, newSuggestionText],
]);

export function digestMessage(
  { suggestions, treeItems }: Digest,
  delivery: LetterDelivery,
): MailMessage {
  const {
    greeting,
    reason,
    subject,
    suggestions: suggestionsTitle,
    tree: treeTitle,
  } = copy.emailNews;
  const sections = [
    { lines: titledLines(treeItems), title: treeTitle },
    { lines: suggestionLines(suggestions), title: suggestionsTitle },
  ];
  return letterMessage({ greeting, reason, search: '', sections, subject }, delivery);
}

function suggestionLines(news: ReadonlyArray<StoredNotification>): ReadonlyArray<string> {
  return [...suggestionTexts].flatMap(([kind, countedText]) => {
    const count = news.filter((entry) => entry.kind === kind).length;
    return count === 0 ? [] : [countedText(count)];
  });
}

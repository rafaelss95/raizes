import type { Digest } from '#source/infrastructure/email-news/digest';
import type { MailMessage } from '#source/infrastructure/email-news/mail-message';
import type { TreeNews } from '#source/infrastructure/email-news/tree-news';
import type { StoredNotification } from '#source/infrastructure/notifications';
import {
  addedSuggestionText,
  approvedSuggestionText,
  copy,
  emailNewsTreeText,
  newSuggestionText,
  questionText,
  refusedSuggestionText,
  replyText,
} from '#source/copy';
import { NotificationKind } from '#source/infrastructure/wire-format';

const BELL_SEARCH = '?notifications';
const BUTTON_STYLE =
  'background:rgb(45, 90, 61);border-radius:8px;color:white;display:inline-block;font-weight:600;padding:12px 20px;text-decoration:none';
const FONT_STYLE = 'font-family:Georgia,serif;font-size:17px;line-height:1.5';
const MAXIMUM_TITLE_COUNT = 6;
const SMALL_STYLE = 'color:dimgray;font-size:14px';
const suggestionTexts = {
  [NotificationKind.ADDED]: addedSuggestionText,
  [NotificationKind.APPROVED]: approvedSuggestionText,
  [NotificationKind.QUESTION]: questionText,
  [NotificationKind.REFUSED]: refusedSuggestionText,
  [NotificationKind.REPLY]: replyText,
  [NotificationKind.SUGGESTION]: newSuggestionText,
} satisfies Record<SuggestionNotificationKind, (count: number) => string>;

export function digestMessage(
  digest: Digest,
  { isTest, recipient, sender, siteAddress }: DigestDelivery,
): MailMessage {
  const { emailNews, text } = copy;
  const stopAddress = new URL(BELL_SEARCH, siteAddress).href;
  const siteLink = new URL(siteAddress).href;
  const sections = [
    { lines: treeLines(digest.tree), title: emailNews.tree },
    { lines: suggestionLines(digest.suggestions), title: emailNews.suggestions },
  ].filter(({ lines }) => lines.length > 0);
  const openings = [isTest ? [emailNews.test] : [], digestGreeting(digest)].flat();
  const footer = [emailNews.reason, emailNews.stopHint, `${emailNews.stop}: ${stopAddress}`];
  return {
    html: [
      `<div style="${FONT_STYLE}">`,
      openings.map((line) => `<p>${escapedText(line)}</p>`),
      sections.map((section) => sectionHtml(section)),
      `<p><a href="${siteLink}" style="${BUTTON_STYLE}">${emailNews.open}</a></p>`,
      `<p style="${SMALL_STYLE}">${emailNews.reason}<br>${escapedText(emailNews.stopHint)} <a href="${stopAddress}">${emailNews.stop}</a></p>`,
      '</div>',
    ]
      .flat()
      .join('\n'),
    recipient,
    sender,
    senderName: text.siteName,
    stopAddress,
    subject: emailNews.subject,
    text: [
      openings,
      sections.map((section) => sectionText(section)),
      `${emailNews.open}: ${siteLink}`,
      footer.join('\n'),
    ]
      .flat()
      .join('\n\n'),
  };
}

function digestGreeting({ suggestions, tree }: Digest): ReadonlyArray<string> {
  return suggestions.length + tree.length > 0 ? [copy.emailNews.greeting] : [];
}

function escapedText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function sectionHtml({ lines, title }: DigestSection): string {
  const items = lines.map((line) => `<li>${escapedText(line)}</li>`);
  return `<p><strong>${title}</strong></p><ul>${items.join('')}</ul>`;
}

function sectionText({ lines, title }: DigestSection): string {
  const items = lines.map((line) => `- ${line}`);
  return `${title}\n${items.join('\n')}`;
}

function suggestionLines(news: ReadonlyArray<StoredNotification>): ReadonlyArray<string> {
  const kinds: ReadonlyArray<string> = news.map(({ kind }) => kind);
  return Object.entries(suggestionTexts).flatMap(([kind, textOf]) => {
    const count = kinds.filter((each) => each === kind).length;
    return count === 0 ? [] : [textOf(count)];
  });
}

function treeLines(news: ReadonlyArray<TreeNews>): ReadonlyArray<string> {
  const sorted = news.toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
  const titles = [...new Set(sorted.flatMap(({ title }) => title ?? []))].slice(
    0,
    MAXIMUM_TITLE_COUNT,
  );
  const hiddenCount = news.filter(({ title }) => title == null || !titles.includes(title)).length;
  return hiddenCount === 0 ? titles : [...titles, emailNewsTreeText(hiddenCount, titles.length)];
}

export type DigestDelivery = {
  isTest: boolean;
  recipient: string;
  sender: string;
  siteAddress: string;
};

type DigestSection = { lines: ReadonlyArray<string>; title: string };

type SuggestionNotificationKind = Exclude<
  NotificationKind,
  NotificationKind.BACKUP | NotificationKind.FAILURE
>;

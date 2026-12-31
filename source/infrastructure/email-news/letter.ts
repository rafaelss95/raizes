import type { MailMessage } from '#source/infrastructure/email-news/mail-message';
import { copy } from '#source/copy';

const BUTTON_STYLE =
  'background:rgb(45, 90, 61);border-radius:8px;color:white;display:inline-block;font-weight:600;padding:12px 20px;text-decoration:none';
const FONT_STYLE = 'font-family:Georgia,serif;font-size:17px;line-height:1.5';
const SMALL_STYLE = 'color:dimgray;font-size:14px';
const STOP_SEARCH = '?notifications';

export function letterMessage(
  { greeting, reason, search, sections, subject }: Letter,
  { isTest, recipient, sender, siteAddress }: LetterDelivery,
): MailMessage {
  const { emailNews, text } = copy;
  const stopAddress = new URL(STOP_SEARCH, siteAddress).href;
  const siteLink = new URL(search, siteAddress).href;
  const shownSections = sections.filter(({ lines }) => lines.length > 0);
  const openings = [
    isTest ? [emailNews.test] : [],
    shownSections.length === 0 ? [] : [greeting],
  ].flat();
  const footer = [reason, emailNews.stopHint, `${emailNews.stop}: ${stopAddress}`];
  return {
    html: [
      `<div style="${FONT_STYLE}">`,
      openings.map((line) => `<p>${escapedText(line)}</p>`),
      shownSections.map((section) => sectionHtml(section)),
      `<p><a href="${siteLink}" style="${BUTTON_STYLE}">${emailNews.open}</a></p>`,
      `<p style="${SMALL_STYLE}">${reason}<br>${escapedText(emailNews.stopHint)} <a href="${stopAddress}">${emailNews.stop}</a></p>`,
      '</div>',
    ]
      .flat()
      .join('\n'),
    recipient,
    sender,
    senderName: text.siteName,
    stopAddress,
    subject,
    text: [
      openings,
      shownSections.map((section) => sectionText(section)),
      `${emailNews.open}: ${siteLink}`,
      footer.join('\n'),
    ]
      .flat()
      .join('\n\n'),
  };
}

function escapedText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function sectionHtml({ lines, title }: LetterSection): string {
  const items = lines.map((line) => `<li>${escapedText(line)}</li>`);
  return `<p><strong>${title}</strong></p><ul>${items.join('')}</ul>`;
}

function sectionText({ lines, title }: LetterSection): string {
  const items = lines.map((line) => `- ${line}`);
  return `${title}\n${items.join('\n')}`;
}

type Letter = {
  greeting: string;
  reason: string;
  search: string;
  sections: ReadonlyArray<LetterSection>;
  subject: string;
};

export type LetterDelivery = {
  isTest: boolean;
  recipient: string;
  sender: string;
  siteAddress: string;
};

type LetterSection = { lines: ReadonlyArray<string>; title: string };

import type { DateAction } from '#source/client/family-dates/date-details';
import { dateDetails } from '#source/client/family-dates/date-details';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { factSourceHtml } from '#source/client/panel/source-links';
import { dateDetailsTexts } from '#source/client/texts/date-sentences-texts';

export function dateDetailsHtml(key: string, now: Date): string | null {
  const details = dateDetails(key, now);
  if (details == null) {
    return null;
  }
  const { actions, lines, sentence, sources } = details;
  const sentenceHtml =
    sentence.length === 0 ? '' : `<p class="date-sentence">${escapedHtml(sentence)}</p>`;
  const lineHtmls = lines.map(({ label, text }) => detailLineHtml(label, escapedHtml(text)));
  return `${sentenceHtml}${lineHtmls.join('')}${documentsHtml(sources)}${actionsHtml(actions)}`;
}

function actionsHtml(actions: ReadonlyArray<DateAction>): string {
  const buttons = actions.map(
    ({ personId, text }) =>
      `<button class="button" type="button" data-go-to-person="${personId}">${escapedHtml(text)}</button>`,
  );
  return `<div class="button-row date-actions">${buttons.join('')}</div>`;
}

function documentsHtml(sources: ReadonlyArray<string>): string {
  const links = sources.flatMap((source) => {
    const link = factSourceHtml(source);
    return link.length === 0 ? [] : [`<div>${link}</div>`];
  });
  const { document, documents } = dateDetailsTexts;
  return links.length === 0
    ? ''
    : detailLineHtml(links.length === 1 ? document : documents, links.join(''));
}

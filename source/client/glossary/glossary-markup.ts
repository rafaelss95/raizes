import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import { glossaryMatches } from '#source/client/glossary/glossary-matches';
import { escapedHtml } from '#source/client/page/dom';
import { plainText, spansInMarkup } from '#source/client/page/markup-text';
import { glossaryTexts } from '#source/client/texts/glossary-texts';

const CLOSED_PATTERN = /<(?<name>a|button|dl|h4)\b.*?<\/\k<name>>/gsu;
const MARKED_WORD_PATTERN = /data-glossary-word="(?<id>[^"]+)"/gu;

export function glossaryNoteHtml({ id, meaning, word }: GlossaryEntry): string {
  return `<b class="glossary-note-word">${escapedHtml(word)}</b><p>${escapedHtml(meaning)}</p><button class="glossary-note-link" data-open-glossary="${id}" type="button">${glossaryTexts.openGlossary}</button>`;
}

export function withGlossaryMarks(html: string, marked: Set<string>): string {
  for (const { groups } of html.matchAll(MARKED_WORD_PATTERN)) {
    marked.add(groups?.id ?? '');
  }
  const { places, text } = plainText(html);
  const closed = closedSpans(html);
  let written = '';
  let place = 0;
  for (const match of glossaryMatches(text)) {
    const spans = spansInMarkup(places, match);
    const isClosed = spans.some(({ end, start }) =>
      closed.some((each) => start < each.end && end > each.start),
    );
    if (isClosed || marked.has(match.entry.id)) {
      continue;
    }
    marked.add(match.entry.id);
    for (const { end, start } of spans) {
      written += `${html.slice(place, start)}<span aria-haspopup="dialog" class="glossary-word" data-glossary-word="${match.entry.id}" role="button" tabindex="0">${html.slice(start, end)}</span>`;
      place = end;
    }
  }
  return `${written}${html.slice(place)}`;
}

function closedSpans(html: string): ReadonlyArray<MarkupSpan> {
  return [...html.matchAll(CLOSED_PATTERN)].map(({ 0: closed, index }) => ({
    end: index + closed.length,
    start: index,
  }));
}

type MarkupSpan = { end: number; start: number };

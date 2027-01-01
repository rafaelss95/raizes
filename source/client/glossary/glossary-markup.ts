import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import type { GlossaryUse } from '#source/client/glossary/glossary-uses';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { documentLabel } from '#source/client/family/document-label';
import { groupedBy } from '#source/client/family/grouped';
import { glossaryMatches } from '#source/client/glossary/glossary-matches';
import { escapedHtml } from '#source/client/page/dom';
import { plainText, spansInMarkup } from '#source/client/page/markup-text';
import { glossaryTexts, placesCountText, writtenAsText } from '#source/client/texts/glossary-texts';

const CLOSED_PATTERN = /<(?<name>a|button|dl|h4)\b.*?<\/\k<name>>/gsu;
const MARKED_WORD_PATTERN = /data-glossary-word="(?<id>[^"]+)"/gu;

export function glossaryListHtml(uses: ReadonlyArray<GlossaryUse>): string {
  if (uses.length === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.LENS,
      hint: glossaryTexts.emptyHint,
      title: glossaryTexts.empty,
    });
  }
  const sections = [...groupedBy(uses, ({ entry }) => entry.id.charAt(0))].map(
    ([initial, listed]) =>
      `<section class="question-section"><h3 class="question-section-title">${initial.toUpperCase()}</h3><dl class="glossary-words">${listed.map((use) => useHtml(use)).join('')}</dl></section>`,
  );
  return `${sections.join('')}<p class="glossary-sources">${glossaryTexts.sources}</p>`;
}

export function glossaryPlacesHtml({ documents, people }: GlossaryUse): string {
  return [
    placesHtml(
      glossaryTexts.documents,
      documents.map(({ document, written }) => {
        const label = escapedHtml(documentLabel(document));
        return `<button class="glossary-place" data-document="${document.id}" data-written="${escapedHtml(written)}" type="button">${label}</button>`;
      }),
    ),
    placesHtml(
      glossaryTexts.people,
      people.map(
        ({ id, name }) =>
          `<button class="glossary-place" data-person="${id}" type="button">${escapedHtml(name)}</button>`,
      ),
    ),
  ].join('');
}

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

function placesHtml(label: string, rows: ReadonlyArray<string>): string {
  return rows.length === 0
    ? ''
    : `<h4 class="glossary-places-title">${label}</h4><ul class="glossary-places-list">${rows.map((row) => `<li class="glossary-places-item">${row}</li>`).join('')}</ul>`;
}

function useHtml({ documents, entry, people, spellings }: GlossaryUse): string {
  const { id, meaning, word } = entry;
  const writtenAs =
    spellings.length === 0
      ? ''
      : `<dd class="glossary-spellings">${escapedHtml(writtenAsText(spellings))}</dd>`;
  return `<div class="glossary-entry" data-entry="${id}"><dt class="glossary-title">${escapedHtml(word)}</dt><dd>${escapedHtml(meaning)}</dd>${writtenAs}<dd><button aria-expanded="false" class="glossary-count" data-places-of="${id}" type="button">${placesCountText(documents.length, people.length)}</button><div class="glossary-places" data-part="places" hidden></div></dd></div>`;
}

type MarkupSpan = { end: number; start: number };

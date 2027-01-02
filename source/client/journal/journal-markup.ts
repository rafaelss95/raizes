import type { Journal } from '#source/client/journal/journal-client';
import type { JournalDay } from '#source/client/journal/journal-days';
import type { JournalRow } from '#source/client/journal/journal-row';
import { attemptsOf } from '#source/client/journal/attempts';
import { journalDays } from '#source/client/journal/journal-days';
import { foldHtml, journalRowsHtml } from '#source/client/journal/journal-row';
import { placesHint, searchRow } from '#source/client/journal/search-row';
import { escapedHtml } from '#source/client/page/dom';
import {
  agentRequestsText,
  dayText,
  emptyPlacesText,
  journalTexts,
  sentText,
} from '#source/client/texts/journal-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';

const SHOWN_INQUIRY_COUNT = 2;
const SHOWN_SEARCH_COUNT = 4;

export function attemptsHtml(
  journal: Journal,
  personIds: ReadonlyArray<string>,
  now: Date,
): string {
  const { expected, searched } = attemptsOf(journal, personIds, now);
  return [
    sectionHtml(journalTexts.expected, expected, SHOWN_INQUIRY_COUNT),
    sectionHtml(journalTexts.searched, searched, SHOWN_SEARCH_COUNT),
  ].join('');
}

export function journalHtml({ inquiries, searches }: Journal, now: Date): string {
  const days = journalDays(inquiries, searches, now);
  return days.length === 0
    ? emptyListHtml({
        drawing: EmptyDrawing.LEAF,
        hint: journalTexts.emptyJournalHint,
        title: journalTexts.emptyJournal,
      })
    : days.map((day) => dayHtml(day)).join('');
}

function dayHtml({ asked, day, dayCount, emptySearches, notes, sent }: JournalDay): string {
  const lines = notes.map(
    ({ address, isFound, text, title }) =>
      `<li class="journal-event"${isFound ? ' data-found' : ''}><b>${escapedHtml(title)}</b>${text.length === 0 ? '' : `<p class="journal-event-text">${escapedHtml(text)}</p>`}${linkHtml(address)}</li>`,
  );
  const folds = [
    emptySearches.length === 0
      ? ''
      : foldHtml(
          emptyPlacesText(emptySearches.length),
          placesHint(emptySearches),
          journalRowsHtml(emptySearches.map((search) => searchRow(search))),
        ),
    sent.length === 0
      ? ''
      : foldHtml(
          sentText(sent.length),
          '',
          journalRowsHtml(
            sent.map(({ inquiry, step }) => ({
              chip: null,
              details: [],
              inquiryId: inquiry.id,
              text: step.text ?? '',
              title: inquiry.institution,
            })),
          ),
        ),
    asked.length === 0
      ? ''
      : foldHtml(
          agentRequestsText(asked.length),
          '',
          journalRowsHtml(asked.map((search) => searchRow(search))),
        ),
  ];
  return `<section class="question-section"><h3 class="question-section-title">${dayText(day, dayCount)}</h3>${lines.length === 0 ? '' : `<ol class="journal-line">${lines.join('')}</ol>`}${folds.join('')}</section>`;
}

function linkHtml(address: string): string {
  return address.length === 0
    ? ''
    : `<a class="journal-link" href="${escapedHtml(address)}" rel="noopener" target="_blank">${journalTexts.seeSource}</a>`;
}

function sectionHtml(title: string, rows: ReadonlyArray<JournalRow>, shownCount: number): string {
  return rows.length === 0
    ? ''
    : `<section class="suggestion-section"><h3 class="suggestion-section-title">${title}</h3>${journalRowsHtml(rows, shownCount)}</section>`;
}

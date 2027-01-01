import type { Inquiry, Search } from '#source/client/family/family-types';
import type { Journal } from '#source/client/journal/journal-client';
import type { JournalDay } from '#source/client/journal/journal-days';
import type { JournalRow } from '#source/client/journal/journal-row';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { SearchOutcome } from '#source/client/family/family-types';
import { inquiryRow } from '#source/client/journal/inquiry-markup';
import { isPending } from '#source/client/journal/inquiry-status';
import { journalDays } from '#source/client/journal/journal-days';
import { ChipTone, chipHtml, foldHtml, journalRowsHtml } from '#source/client/journal/journal-row';
import { escapedHtml } from '#source/client/page/dom';
import {
  agentRequestsText,
  dayText,
  emptyPlacesText,
  journalTexts,
  outcomeTexts,
  sentText,
  untitledTexts,
} from '#source/client/texts/journal-texts';

const HINT_PLACE_COUNT = 3;
const SHOWN_INQUIRY_COUNT = 2;
const SHOWN_SEARCH_COUNT = 4;
const toneOfOutcome = {
  [SearchOutcome.ASKED]: ChipTone.WAITING,
  [SearchOutcome.CLUE]: ChipTone.WAITING,
  [SearchOutcome.DISCARDED]: ChipTone.QUIET,
  [SearchOutcome.EMPTY]: ChipTone.QUIET,
  [SearchOutcome.FOUND]: ChipTone.FOUND,
} satisfies Record<SearchOutcome, ChipTone>;

export function attemptsHtml(
  { inquiries, searches }: Journal,
  personIds: ReadonlyArray<string>,
  now: Date,
): string {
  const isAbout = (entry: Inquiry | Search): boolean =>
    entry.personIds.some((id) => personIds.includes(id));
  const asked = inquiries.filter((inquiry) => isAbout(inquiry));
  const expected = asked.filter((inquiry) => isPending(inquiry));
  const closed = asked.filter(
    ({ steps }) => steps.length > 0 && !expected.some((one) => one.steps === steps),
  );
  const searched = searches
    .filter((search) => isAbout(search) && search.outcome !== SearchOutcome.ASKED)
    .toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
  return [
    sectionHtml(
      journalTexts.expected,
      expected.map((inquiry) => inquiryRow(inquiry, now)),
      SHOWN_INQUIRY_COUNT,
    ),
    sectionHtml(
      journalTexts.searched,
      [
        searched.map((search) => searchRow(search)),
        closed.map((one) => inquiryRow(one, now)),
      ].flat(),
      SHOWN_SEARCH_COUNT,
    ),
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
  const places = [...new Set(emptySearches.map((search) => searchTitle(search)))];
  const folds = [
    emptySearches.length === 0
      ? ''
      : foldHtml(
          emptyPlacesText(emptySearches.length),
          places.slice(0, HINT_PLACE_COUNT).join(', '),
          journalRowsHtml(emptySearches.map((search) => searchRow(search))),
        ),
    sent.length === 0
      ? ''
      : foldHtml(
          sentText(sent.length),
          '',
          journalRowsHtml(
            sent.map(({ inquiry, step }) => ({
              chipHtml: '',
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

function searchRow(search: Search): JournalRow {
  const { address = '', names = [], outcome, text, years = '' } = search;
  return {
    address,
    chipHtml: chipHtml(outcomeTexts[outcome], toneOfOutcome[outcome]),
    details: [
      [journalTexts.years, years],
      [journalTexts.names, names.join(', ')],
    ],
    text,
    title: searchTitle(search),
  };
}

function searchTitle({ outcome, place = '', title = '' }: Search): string {
  return title || place || untitledTexts[outcome];
}

function sectionHtml(title: string, rows: ReadonlyArray<JournalRow>, shownCount: number): string {
  return rows.length === 0
    ? ''
    : `<section class="suggestion-section"><h3 class="suggestion-section-title">${title}</h3>${journalRowsHtml(rows, shownCount)}</section>`;
}

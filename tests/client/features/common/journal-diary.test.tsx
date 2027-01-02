import { render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Inquiry, Search } from '#source/client/family/family-types';
import type { Journal } from '#source/client/journal/journal-client';
import { InquiryStepKind, SearchOutcome } from '#source/client/family/family-types';
import { Attempts } from '#source/client/features/common/attempts';
import { JournalDiary } from '#source/client/features/common/journal-diary';
import {
  agentRequestsText,
  emptyPlacesText,
  journalTexts,
  moreText,
  outcomeTexts,
  sentText,
} from '#source/client/texts/journal-texts';
import { inquiryOf, searchOf } from '#tests/support/journal-entries';

const EMPTY_COUNT = 2;
const FOLDED_COUNT = 3;
const NOW = new Date('2026-03-11T12:00:00Z');
const onOpenInquiry = vi.fn<(id: string) => void>();
const sent = { date: '2026-03-10', kind: InquiryStepKind.SENT, text: 'Asked for the book' };

function foldNamed(name: string): HTMLElement {
  const folds = screen.getAllByTestId('fold');
  return folds.find(({ textContent }) => textContent.startsWith(name)) ?? document.body;
}

function journalOf(inquiries: ReadonlyArray<Inquiry>, searches: ReadonlyArray<Search>): Journal {
  return { failure: null, inquiries, searches };
}

function showAttempts(journal: Journal, personId = 'grandfather'): string {
  const { container } = render(
    <Attempts journal={journal} now={NOW} onOpenInquiry={onOpenInquiry} personIds={[personId]} />,
  );
  return container.textContent;
}

test('says when the diary is still blank', () => {
  render(<JournalDiary journal={journalOf([], [])} now={NOW} onOpenInquiry={onOpenInquiry} />);
  expect(screen.getByText(journalTexts.emptyJournal)).toBeVisible();
});

test('folds what found nothing, what was sent, and what was asked', () => {
  const journal = journalOf(
    [inquiryOf([sent, { date: '2026-03-11', kind: InquiryStepKind.FOUND }])],
    [
      searchOf(),
      searchOf({ names: ['Rui', 'Ruy'], place: 'Port parish', years: '1880 a 1890' }),
      searchOf({ outcome: SearchOutcome.ASKED, place: '' }),
      searchOf({ address: 'https://example.test/a', outcome: SearchOutcome.FOUND, title: 'A <b>' }),
      searchOf({ outcome: SearchOutcome.DISCARDED, text: '', title: 'Rui the baker' }),
      searchOf({ outcome: SearchOutcome.CLUE, place: '' }),
    ],
  );
  render(<JournalDiary journal={journal} now={NOW} onOpenInquiry={onOpenInquiry} />);
  const places = foldNamed(emptyPlacesText(EMPTY_COUNT));
  expect(places).not.toHaveAttribute('open');
  expect(places).toHaveTextContent('Lake parish, Port parish');
  expect(places).toHaveTextContent(`${journalTexts.names}: Rui, Ruy`);
  expect(places).toHaveTextContent(`${journalTexts.years}: 1880 a 1890`);
  expect(screen.getByText(agentRequestsText(1))).toBeVisible();
  expect(screen.getAllByRole('listitem').at(0)).toHaveTextContent('Archive');
  expect(screen.getByRole('link')).toHaveAttribute('href', 'https://example.test/a');
  expect(screen.getByText(`${outcomeTexts.discarded}: Rui the baker`)).toBeVisible();
  expect(screen.getAllByRole('heading').map(({ textContent }) => textContent)).toStrictEqual([
    expect.stringContaining('Hoje'),
    expect.stringContaining('Ontem'),
  ]);
  within(foldNamed(sentText(1)))
    .getByRole('button', { hidden: true })
    .click();
  expect(onOpenInquiry).toHaveBeenCalledExactlyOnceWith('harbour');
});

test('shows in a question only what is about its people', () => {
  const others = { personIds: ['cousin'] };
  const journal = journalOf(
    [
      inquiryOf([sent]),
      inquiryOf([{ date: '2026-03-01', kind: InquiryStepKind.REFUSED }], {
        id: 'shut',
        institution: 'Shut Archive',
      }),
      inquiryOf([], { id: 'idea', institution: 'Idea Archive' }),
      inquiryOf([sent], { ...others, id: 'other', institution: 'Other Archive' }),
    ],
    [searchOf(), searchOf({ ...others, place: 'Far parish' })],
  );
  const text = showAttempts(journal);
  const [expected, searched] = screen.getAllByRole('heading');
  expect(expected).toHaveTextContent(journalTexts.expected);
  expect(searched).toHaveTextContent(journalTexts.searched);
  expect(text).toContain('Harbour Archive');
  expect(text).toContain('Shut Archive');
  expect(text).toContain('Lake parish');
  expect(text).not.toMatch(/Idea Archive|Other Archive|Far parish/u);
  expect(showAttempts(journal, 'nobody')).toBe('');
});

test('keeps a long list of searches folded', () => {
  const searches = Array.from({ length: 7 }, () => searchOf());
  showAttempts(journalOf([], searches));
  const fold = foldNamed(moreText(FOLDED_COUNT));
  const rows = within(fold).getAllByRole('listitem', { hidden: true });
  expect(rows).toHaveLength(FOLDED_COUNT);
});

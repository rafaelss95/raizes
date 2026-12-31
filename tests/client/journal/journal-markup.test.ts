import { expect, test } from 'vitest';
import { InquiryStepKind, SearchOutcome } from '#source/client/family/family-types';
import { attemptsHtml, journalHtml } from '#source/client/journal/journal-markup';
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
const sent = { date: '2026-03-10', kind: InquiryStepKind.SENT, text: 'Asked for the book' };

function journalOf(
  inquiries: ReadonlyArray<ReturnType<typeof inquiryOf>>,
  searches: ReadonlyArray<ReturnType<typeof searchOf>>,
): Parameters<typeof journalHtml>[0] {
  return { failure: null, inquiries, searches };
}

test('says when the diary is still blank', () => {
  expect(journalHtml(journalOf([], []), NOW)).toContain(journalTexts.emptyJournal);
});

test('folds what found nothing, what was sent, and what was asked', () => {
  const html = journalHtml(
    journalOf(
      [inquiryOf([sent, { date: '2026-03-11', kind: InquiryStepKind.FOUND }])],
      [
        searchOf(),
        searchOf({ names: ['Rui', 'Ruy'], place: 'Port parish', years: '1880 a 1890' }),
        searchOf({ outcome: SearchOutcome.ASKED, place: '' }),
        searchOf({
          address: 'https://example.test/a',
          outcome: SearchOutcome.FOUND,
          title: 'A <b>',
        }),
        searchOf({ outcome: SearchOutcome.DISCARDED, text: '', title: 'Rui the baker' }),
        searchOf({ outcome: SearchOutcome.CLUE, place: '' }),
      ],
    ),
    NOW,
  );
  expect(html).toContain(emptyPlacesText(EMPTY_COUNT));
  expect(html).toContain('Lake parish, Port parish');
  expect(html).toContain('Rui, Ruy');
  expect(html).toContain('1880 a 1890');
  expect(html).toContain(sentText(1));
  expect(html).toContain(agentRequestsText(1));
  expect(html).toContain('A &lt;b&gt;');
  expect(html).toContain('href="https://example.test/a"');
  expect(html).toContain(`${outcomeTexts.discarded}: Rui the baker`);
  expect(html.indexOf('Hoje')).toBeLessThan(html.indexOf('Ontem'));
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
  const html = attemptsHtml(journal, ['grandfather'], NOW);
  expect(html).toContain(journalTexts.expected);
  expect(html).toContain(journalTexts.searched);
  expect(html).toContain('Harbour Archive');
  expect(html).toContain('Shut Archive');
  expect(html).toContain('Lake parish');
  expect(html).not.toMatch(/Idea Archive|Other Archive|Far parish/u);
  expect(attemptsHtml(journal, ['nobody'], NOW)).toBe('');
});

test('keeps a long list of searches folded', () => {
  const searches = Array.from({ length: 7 }, () => searchOf());
  expect(attemptsHtml(journalOf([], searches), ['grandfather'], NOW)).toContain(
    moreText(FOLDED_COUNT),
  );
});

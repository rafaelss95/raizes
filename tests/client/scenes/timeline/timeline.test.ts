import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import type { FactDate } from '#source/client/scenes/timeline/timeline-facts';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { isNight } from '#source/client/scenes/timeline/fireflies';
import { collectFacts, readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { timelineHtml } from '#source/client/scenes/timeline/timeline-rows';
import { timelineCopy } from '#source/client/texts/timeline-texts';
import { sampleFamily } from '#tests/support/sample-family';

const changes = new Map<string, Partial<Person>>([
  ['child', { birth: '02/03/2001, Vila Nova/XX' }],
  [
    'grandfather',
    { baptism: 'março/1930', birth: '01/02/1930', death: '03/04/1999', marriage: '05/06/1955' },
  ],
  ['grandmother', { marriage: '05/06/1955', shortBirth: '~1932' }],
]);

beforeEach(() => {
  const people = sampleFamily.people.map((person) =>
    structuredClone({ ...person, ...changes.get(person.id) }),
  );
  setFamily({ ...sampleFamily, people });
  setViewer(null);
  viewState.rootId = 'child';
});

test.each([
  ['02/03/2001, Vila Nova/XX', '', '2/3/2001 Vila Nova/XX'],
  ['março/1930', '', '0/3/1930 '],
  ['', '~1932', '0/0/~1932 '],
  ['desconhecida', '', 'none'],
])('reads the date %s %s', (text, card, expected) => {
  expect(writtenFact(readFactDate(text, card))).toBe(expected);
});

test('puts the facts in order, with the marriage only once', () => {
  const facts = collectFacts().map(({ kind, year }) => `${year} ${kind}`);
  expect(facts).toStrictEqual([
    '1930 birth',
    '1930 baptism',
    '1932 birth',
    '1955 marriage',
    '1999 death',
    '2001 birth',
  ]);
});

test('counts the age at death', () => {
  const ages = collectFacts().map(({ age }) => age);
  expect(ages.join('')).toBe('69');
});

test('writes the years, the long gaps and the undated people', () => {
  const html = timelineHtml();
  expect(html).toContain('years-passed');
  expect(html).toContain(timelineCopy.married);
  expect(html).toContain('data-year="now"');
});

test('marks the birth of the viewer', () => {
  setViewer('child');
  expect(timelineHtml()).toContain('fact birth viewer');
});

test.each([
  ['04:59', true],
  ['05:00', false],
  ['17:59', false],
  ['18:00', true],
])('at %s the night is %s', (hour, expected) => {
  expect(isNight(new Date(`2026-01-01T${hour}`))).toBe(expected);
});

function writtenFact(date: FactDate | null): string {
  if (date == null) {
    return 'none';
  }
  const { day, isApproximate, month, place, year } = date;
  return `${day}/${month}/${isApproximate ? '~' : ''}${year} ${place}`;
}

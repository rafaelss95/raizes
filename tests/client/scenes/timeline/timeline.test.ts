import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { FactDate } from '#source/client/scenes/timeline/timeline-facts';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { isNight } from '#source/client/scenes/timeline/fireflies';
import {
  collectFacts,
  FactKind,
  readFactDate,
} from '#source/client/scenes/timeline/timeline-facts';
import { timelineHtml } from '#source/client/scenes/timeline/timeline-rows';
import { timelineCopy } from '#source/client/texts/timeline-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  pageRoot,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { sampleFamily } from '#tests/support/sample-family';

const CLOSING_IN_MILLISECONDS = 280;
const FRAME_IN_MILLISECONDS = 20;
const NARROW_WIDTH_IN_PIXELS = 400;
const WIDE_WIDTH_IN_PIXELS = 1200;
const changes = new Map<string, Partial<Person>>([
  ['child', { birth: '02/03/2001, Vila Nova/XX' }],
  [
    'grandfather',
    { baptism: 'março/1930', birth: '01/02/1930', death: '03/04/1999', marriage: '05/06/1955' },
  ],
  ['grandmother', { marriage: '05/06/1955', shortBirth: '~1932' }],
]);

beforeEach(() => {
  setFamily({ ...sampleFamily, people: datedPeople() });
  setViewer(null);
  viewState.rootId = 'child';
});

test.each([
  ['02/03/2001, Vila Nova/XX', '', '2/3/2001 Vila Nova/XX'],
  ['março/1930', '', '0/3/1930 '],
  ['', '~1932', '0/0/~1932 '],
  ['', 'n. 01/02/1930', '1/2/1930 '],
  ['', '~01/02/1930', '0/0/1930 '],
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

test('keeps the month of a birth written in words', () => {
  setFamily(familyWith('grandfather', { birth: 'março/1930', shortBirth: '~1930' }));
  const births = collectFacts().filter(({ kind }) => kind === FactKind.BIRTH);
  expect(births.map((birth) => writtenFact(birth))).toContain('0/3/1930 ');
});

test.each([
  ['the wife does not tell it', { marriage: '' }],
  ['the wife tells it with the place', { marriage: '05/06/1955, Vila Nova/XX' }],
])('tells a marriage once when %s', (_title, changed) => {
  setFamily(familyWith('grandmother', changed));
  const marriages = collectFacts().filter(({ kind }) => kind === FactKind.MARRIAGE);
  expect(marriages.map(({ people: couple }) => couple)).toStrictEqual([
    ['grandfather', 'grandmother'],
  ]);
});

test('keeps the place that only one of the couple tells', () => {
  setFamily(familyWith('grandmother', { marriage: '05/06/1955, Vila Nova/XX' }));
  const marriages = collectFacts().filter(({ kind }) => kind === FactKind.MARRIAGE);
  expect(marriages.map((marriage) => writtenFact(marriage))).toStrictEqual([
    '5/6/1955 Vila Nova/XX',
  ]);
});

test('does not borrow the place of a marriage with another date', () => {
  setFamily(familyWith('grandmother', { marriage: '07/08/1955, Vila Nova/XX' }));
  const marriages = collectFacts().filter(({ kind }) => kind === FactKind.MARRIAGE);
  expect(marriages.map(({ place }) => place)).toStrictEqual(['']);
});

test('does not choose between two partners', () => {
  setFamily(familyWith('father', { marriage: '05/06/1990' }));
  expect(collectFacts().some(({ year }) => year === 1990)).toBe(false);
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

test('opens the line of the family and grows its tree', () => {
  openTimeline(WIDE_WIDTH_IN_PIXELS);
  expect(controlOf('timeline').hidden).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('timeline'));
  expect(controlOf('timeline-root').getAttribute('width')).toBe(String(WIDE_WIDTH_IN_PIXELS));
  expect(controlsMatching('[data-element="timeline-root"] .mark')).toHaveLength(
    controlsMatching('[data-element="timeline-years"] .fact').length,
  );
  expect(controlMatching('[data-element="timeline-tree"] .foliage').animate).toHaveBeenCalledOnce();
});

test('reveals the rows that come into the screen', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  const observer = FakeAppearanceObserver.last();
  observer?.appear(false);
  expect(controlsMatching('[data-element="timeline-years"] .seen')).toHaveLength(0);
  observer?.appear(true);
  expect(controlsMatching('[data-element="timeline-years"] .fact.seen')).toHaveLength(
    controlsMatching('[data-element="timeline-years"] .fact').length,
  );
  expect(observer?.observed.size).toBe(0);
});

test('shows everything at once for who prefers less motion', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS, true);
  expect(controlsMatching('[data-element="timeline-years"] .fact.seen').length).toBeGreaterThan(0);
  pageAction('closeTimeline')();
  expect(controlOf('timeline').hidden).toBe(true);
  expect(controlOf('timeline-years').textContent).toBe('');
});

test('tells the year that the visitor reaches', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  for (const [index, year] of controlsMatching(
    '[data-element="timeline-years"] .timeline-year',
  ).entries()) {
    year.bounds = { ...year.bounds, top: index * 500 };
  }
  const scroll = controlOf('timeline-scroll');
  Object.assign(scroll, { clientHeight: 600, scrollHeight: 9000, scrollTop: 0 });
  scroll.fire('scroll');
  scroll.fire('scroll');
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  const first = controlOf('timeline-current-year').textContent;
  for (const year of controlsMatching('[data-element="timeline-years"] .timeline-year')) {
    year.bounds = { ...year.bounds, top: -100 };
  }
  scroll.fire('scroll');
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(controlOf('timeline-current-year').textContent).not.toBe(first);
});

test('draws again only when the page changes its width', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  const drawing = controlMatching('[data-element="timeline-root"] .mark');
  Object.assign(controlOf('timeline-root'), { clientWidth: NARROW_WIDTH_IN_PIXELS });
  controlOf('timeline-scroll').fire('resize');
  expect(controlMatching('[data-element="timeline-root"] .mark')).toBe(drawing);
  Object.assign(controlOf('timeline-page'), { clientWidth: WIDE_WIDTH_IN_PIXELS });
  controlOf('timeline-scroll').fire('resize');
  expect(controlMatching('[data-element="timeline-root"] .mark')).not.toBe(drawing);
});

test('goes from a fact to its person', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  controlMatching('[data-element="timeline-years"] [data-person="grandfather"]').fire('click');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('timeline').hidden).toBe(true);
  expect(viewState.selectedId).toBe('grandfather');
});

test('goes from the end of the line to a suggestion', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  controlOf('timeline-years').click();
  expect(controlOf('suggestion-modal').hidden).toBe(true);
  controlOf('timeline-tell').click();
  expect(controlOf('suggestion-modal').hidden).toBe(false);
});

test('closes with Escape and returns the focus', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  controlOf('document').hidden = false;
  pressPageKey('Escape');
  controlOf('document').hidden = true;
  pressPageKey('Enter');
  expect(FakeElement.focused).toBe(controlOf('timeline'));
  pressPageKey('Escape');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('timeline').hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
  pageAction('closeTimeline')();
  controlOf('timeline-scroll').fire('scroll');
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(controlOf('timeline-root').textContent).toBe('');
});

test('uses the ink of the dark theme and lights the fireflies at night', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  const light = controlMatching('[data-element="timeline-tree"] .wood').getAttribute('fill');
  expect(pageRoot().classList.contains('night')).toBe(false);
  pageRoot().dataset.theme = 'dark';
  pageAction('openTimeline')();
  expect(controlMatching('[data-element="timeline-tree"] .wood').getAttribute('fill')).not.toBe(
    light,
  );
  vi.setSystemTime('2026-03-04T22:00');
  vi.advanceTimersByTime(60_000);
  expect(pageRoot().classList.contains('night')).toBe(true);
});

test('stays open when it opens again before it closes', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  pressPageKey('Escape');
  pressPageKey('Escape');
  pageAction('openTimeline')();
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('timeline').hidden).toBe(false);
  expect(controlsMatching('[data-element="timeline-years"] .fact').length).toBeGreaterThan(0);
});

test('returns the focus to who opened it outside the menu', () => {
  openWholePage();
  controlOf('zoom-in').focus();
  pageAction('openTimeline')();
  pageAction('closeTimeline')();
  expect(FakeElement.focused).toBe(controlOf('zoom-in'));
});

test('keeps the focus inside while it is open', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  pressTab(false);
  expect(FakeElement.focused).toBe(controlOf('timeline'));
  pressTab(true);
  expect(FakeElement.focused).toBe(controlOf('timeline-tell'));
  pressTab(false);
  expect(FakeElement.focused).toBe(controlOf('timeline-close'));
  pressTab(true);
  expect(FakeElement.focused).toBe(controlOf('timeline-tell'));
});

function pressTab(isBackward: boolean): void {
  controlOf('timeline').fire('keydown', { key: 'Tab', shiftKey: isBackward });
}

function familyWith(id: string, changed: Partial<Person>): Family {
  const people = datedPeople();
  Object.assign(people.find((person) => person.id === id) ?? {}, changed);
  return { ...sampleFamily, people };
}

function openTimeline(width: number, isMotionReduced = false): void {
  openWholePage({ family: { ...sampleFamily, people: datedPeople() }, isMotionReduced });
  Object.assign(controlOf('timeline-page'), { clientWidth: width });
  const button = controlMatching('[data-element="menu"] [data-opens="timeline"]');
  button.focus();
  button.fire('click');
}

function datedPeople(): ReadonlyArray<Person> {
  return sampleFamily.people.map((person) =>
    structuredClone({ ...person, ...changes.get(person.id) }),
  );
}

function writtenFact(date: FactDate | null): string {
  if (date == null) {
    return 'none';
  }
  const { day, isApproximate, month, place, year } = date;
  return `${day}/${month}/${isApproximate ? '~' : ''}${year} ${place}`;
}

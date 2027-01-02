import { beforeEach, expect, test, vi } from 'vitest';
import type { FactDate } from '#source/client/family/fact-dates';
import type { Family, Person } from '#source/client/family/family-types';
import {
  closeWindow,
  openWindows,
  openWindowsStore,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { readFactDate } from '#source/client/family/fact-dates';
import { setFamily } from '#source/client/family/family-store';
import { isNight } from '#source/client/scenes/timeline/fireflies';
import { collectFacts, FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { timelineList } from '#source/client/scenes/timeline/timeline-rows';
import { timelineCopy } from '#source/client/texts/timeline-texts';
import { treeInks } from '#source/client/tree/tree-ink';
import { watchSuggestionOpening } from '#tests/client/app/fakes/suggestion-opening';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  markedControls,
  pageRoot,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { listHtml } from '#tests/support/list-html';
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
  ['', '~1930', '0/0/~1930 '],
  ['1930, Vila Nova/XX', '', '0/0/1930 Vila Nova/XX'],
  ['Antes de 1930', '', 'none'],
  ['Entre 01/02/1930 e 03/02/1930', '', '0/2/1930 '],
  ['Entre 1930 e 1932', '', 'none'],
  ['desconhecida', '', 'none'],
])('reads the date %s %s', (text, card, expected) =>
  expect(writtenFact(readFactDate(text, card))).toBe(expected),
);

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
  const html = listHtml(timelineList());
  expect(html).toContain('years-passed');
  expect(html).toContain(timelineCopy.married);
  expect(html).toContain('data-year="now"');
});

test('marks the birth of the viewer', () => {
  setViewer('child');
  expect(listHtml(timelineList())).toContain('fact birth viewer');
});

test.each([
  ['04:59', true],
  ['05:00', false],
  ['17:59', false],
  ['18:00', true],
])('at %s the night is %s', (hour, expected) =>
  expect(isNight(new Date(`2026-01-01T${hour}`))).toBe(expected),
);

test('opens the line of the family and grows its tree', () => {
  openTimeline(WIDE_WIDTH_IN_PIXELS);
  expect(controlOf('timeline').hidden).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('timeline'));
  expect(controlOf('timeline-root').getAttribute('width')).toBe(String(WIDE_WIDTH_IN_PIXELS));
  expect(controlsLike({ data: { top: anyValue }, inside: 'timeline-root' })).toHaveLength(
    controlsLike({ data: { familySide: anyValue }, inside: 'timeline-years', role: 'listitem' })
      .length,
  );
  expect(
    controlLike({ data: { level: anyValue }, inside: 'timeline-tree' }).animate,
  ).toHaveBeenCalledOnce();
});

test('reveals the rows that come into the screen', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  const observer = FakeAppearanceObserver.last();
  observer?.appear(false);
  expect(markedControls('seen', { inside: 'timeline-years' })).toHaveLength(0);
  observer?.appear(true);
  expect(
    markedControls('seen', {
      data: { familySide: anyValue },
      inside: 'timeline-years',
      role: 'listitem',
    }),
  ).toHaveLength(
    controlsLike({ data: { familySide: anyValue }, inside: 'timeline-years', role: 'listitem' })
      .length,
  );
  expect(observer?.observed.size).toBe(0);
});

test('shows everything at once for who prefers less motion', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS, true);
  expect(
    markedControls('seen', {
      data: { familySide: anyValue },
      inside: 'timeline-years',
      role: 'listitem',
    }).length,
  ).toBeGreaterThan(0);
  closeWindow(WindowName.TIMELINE);
  expect(controlOf('timeline').hidden).toBe(true);
  expect(controlOf('timeline-years').textContent).toBe('');
});

test('tells the year that the visitor reaches', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  for (const [index, year] of controlsLike({
    data: { year: anyValue },
    inside: 'timeline-years',
  }).entries()) {
    year.bounds = { ...year.bounds, top: index * 500 };
  }
  const scroll = controlOf('timeline-scroll');
  Object.assign(scroll, { clientHeight: 600, scrollHeight: 9000, scrollTop: 0 });
  scroll.fire('scroll');
  scroll.fire('scroll');
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  const first = controlOf('timeline-current-year').textContent;
  for (const year of controlsLike({ data: { year: anyValue }, inside: 'timeline-years' })) {
    year.bounds = { ...year.bounds, top: -100 };
  }
  scroll.fire('scroll');
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(controlOf('timeline-current-year').textContent).not.toBe(first);
});

test('draws again only when the page changes its width', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  const drawing = controlLike({ data: { top: anyValue }, inside: 'timeline-root' });
  Object.assign(controlOf('timeline-root'), { clientWidth: NARROW_WIDTH_IN_PIXELS });
  controlOf('timeline-scroll').fire('resize');
  expect(controlLike({ data: { top: anyValue }, inside: 'timeline-root' })).toBe(drawing);
  Object.assign(controlOf('timeline-page'), { clientWidth: WIDE_WIDTH_IN_PIXELS });
  controlOf('timeline-scroll').fire('resize');
  expect(controlLike({ data: { top: anyValue }, inside: 'timeline-root' })).not.toBe(drawing);
});

test('goes from a fact to its person', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  controlLike({ data: { person: 'grandfather' }, inside: 'timeline-years' }).fire('click');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('timeline').hidden).toBe(true);
  expect(controlOf('dates-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe('grandfather');
});

test('goes from the end of the line to a suggestion', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  const opening = watchSuggestionOpening();
  controlOf('timeline-years').click();
  expect(opening).not.toHaveBeenCalled();
  controlOf('timeline-tell').click();
  expect(opening).toHaveBeenCalledExactlyOnceWith(null);
});

test('closes with Escape and returns the focus', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  pressPageKey('Enter');
  expect(FakeElement.focused).toBe(controlOf('timeline'));
  pressPageKey('Escape');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('timeline').hidden).toBe(true);
  expect(controlOf('dates-modal').hidden).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('timeline-opener'));
  closeWindow(WindowName.TIMELINE);
  controlOf('timeline-scroll').fire('scroll');
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(controlOf('timeline-root').textContent).toBe('');
});

test('leaves the keys to the document that is open over it', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  openWindowsStore.change(new Map(openWindows()).set(WindowName.DOCUMENT, 'book'));
  pressPageKey('Escape');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('timeline').hidden).toBe(false);
});

test('uses an ink that follows the theme and lights the fireflies at night', () => {
  openTimeline(NARROW_WIDTH_IN_PIXELS);
  expect(controlLike({ inside: 'timeline-tree', part: 'wood' }).getAttribute('fill')).toBe(
    treeInks.limb,
  );
  expect(pageRoot().classList.contains('night')).toBe(false);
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
  expect(
    controlsLike({ data: { familySide: anyValue }, inside: 'timeline-years', role: 'listitem' })
      .length,
  ).toBeGreaterThan(0);
});

test('returns the focus to who opened it outside the dates', () => {
  openWholePage();
  controlOf('zoom-in').focus();
  pageAction('openTimeline')();
  closeWindow(WindowName.TIMELINE);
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
  pageAction('openDates')();
  controlOf('timeline-opener').focus();
  controlOf('timeline-opener').click();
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

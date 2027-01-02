import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { startTimeline } from '#source/client/scenes/timeline/timeline';
import { pageCopy } from '#source/client/texts/page-texts';
import { timelineCopy, withoutYearText, yearsLaterText } from '#source/client/texts/timeline-texts';
import { startScrollBlocking } from '#source/client/windows/scroll-blocking';
import { coverPage } from '#source/client/windows/scroll-lock';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { pageButton } from '#tests/client/support/page-button';
import { settled, settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { datedFamily } from '#tests/support/dated-family';

const FACT_COUNT = 6;
const NARROW_WIDTH_IN_PIXELS = 400;
const WIDE_WIDTH_IN_PIXELS = 1200;
const YEAR_HEIGHT_IN_PIXELS = 500;
const actions = {
  openDocument: vi.fn<(id: string) => void>(),
  openPerson: vi.fn<(id: string) => void>(),
  openSuggestion: vi.fn<() => void>(),
};

beforeEach(async () => {
  vi.clearAllMocks();
  setFamily(datedFamily());
  setViewer('child');
  viewState.rootId = 'child';
  showScreenPage();
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  pageWidth(NARROW_WIDTH_IN_PIXELS);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(boundsOfElement);
  registerPageActions(actions);
  for (const name of [WindowName.DATES, WindowName.DOCUMENT]) {
    registerWindow(name, { close: () => closedWindow(name), open: () => openedWindow(name) });
  }
  await settled(startTimeline);
});

afterEach(async () => {
  await settled(() => closeWindow(WindowName.TIMELINE));
  await vi.waitUntil(() => screen.queryByRole('dialog') == null);
  await settled(() => closeWindow(WindowName.DATES));
});

function pageWidth(width: number): void {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
}

async function openTimeline(): Promise<HTMLElement> {
  await settled(() => pageAction('openTimeline')());
  return screen.getByRole('dialog', { name: pageCopy.timeline });
}

function boundsOfElement(this: HTMLElement): DOMRect {
  const years = screen.queryAllByTestId('timeline-year');
  const order = years.indexOf(this);
  const top = order === -1 ? 0 : order * YEAR_HEIGHT_IN_PIXELS;
  const height = this.dataset.part === 'timeline-years' ? years.length * YEAR_HEIGHT_IN_PIXELS : 20;
  return DOMRect.fromRect({ height, width: 44, x: 0, y: top });
}

function seenMarks(): ReadonlyArray<boolean> {
  return screen.getAllByTestId('timeline-mark').map(({ dataset }) => dataset.seen === 'true');
}

async function scrollTo(top: number): Promise<void> {
  const scroll = elementOf('timeline-scroll', HTMLElement);
  Object.defineProperties(scroll, {
    clientHeight: { configurable: true, value: 600 },
    scrollHeight: { configurable: true, value: 9000 },
  });
  scroll.scrollTop = top;
  await settled(() => {
    fireEvent.scroll(scroll);
  });
}

test('opens the line of the family with a mark for each fact', async () => {
  const timeline = await openTimeline();
  await waitFor(() => expect(timeline).toHaveFocus());
  expect(screen.getAllByTestId('fact')).toHaveLength(FACT_COUNT);
  expect(screen.getAllByTestId('timeline-mark')).toHaveLength(FACT_COUNT);
  expect(screen.getAllByTestId('foliage').length).toBeGreaterThan(FACT_COUNT);
});

test('writes the years, the long gaps, and the undated people', async () => {
  const timeline = await openTimeline();
  const years = screen.getAllByTestId('year-label').map(({ textContent }) => textContent);
  expect(years).toStrictEqual(['1930', '1932', '1955', '1999', '2001', timelineCopy.today]);
  expect(within(timeline).getByText(yearsLaterText(23))).toBeInTheDocument();
  expect(timeline).toHaveTextContent(timelineCopy.married);
  expect(timeline).toHaveTextContent(
    withoutYearText(
      datedFamily().people.length - 'child grandfather grandmother'.split(' ').length,
    ),
  );
});

test('marks the birth of the viewer', async () => {
  await openTimeline();
  const looks = screen.getAllByTestId('fact').map(({ dataset }) => dataset.look);
  expect(looks.filter((look) => look === 'highlighted')).toHaveLength(1);
  expect(screen.getByText(timelineCopy.you)).toBeInTheDocument();
});

test('reveals the rows that come into the screen', async () => {
  await openTimeline();
  const [fact] = screen.getAllByTestId('fact');
  expect(fact).toHaveStyle({ opacity: '0' });
  settledAtOnce(() => FakeAppearanceObserver.last()?.appear(true));
  await waitFor(() => expect(fact).toHaveStyle({ opacity: '1' }));
  expect(FakeAppearanceObserver.last()?.observed.size).toBe(0);
});

test('fills the root and tells the year as the visitor goes down', async () => {
  await openTimeline();
  await scrollTo(0);
  expect(screen.getByTestId('current-year')).toHaveTextContent('1930');
  expect(seenMarks()).toContain(false);
  await scrollTo(1000);
  expect(screen.getByTestId('current-year')).toHaveTextContent('1955');
  expect(seenMarks()).toStrictEqual([true, true, true, true, false, false]);
  await scrollTo(8400);
  expect(screen.getByTestId('current-year')).toBeEmptyDOMElement();
  expect(seenMarks()).not.toContain(false);
});

test('follows the choice of less motion while it is open', async () => {
  preferMotion(MotionPreference.REDUCED);
  await openTimeline();
  await scrollTo(0);
  expect(seenMarks()).not.toContain(false);
  await settled(() => preferMotion(MotionPreference.FREE));
  await scrollTo(0);
  expect(seenMarks()).toContain(false);
});

test('draws again when the page changes its width', async () => {
  await openTimeline();
  const before = screen.getByTestId('timeline-stretch').innerHTML;
  const page = screen.getByTestId('timeline-page');
  await settled(() => {
    fireEvent(page, new Event('resize'));
  });
  expect(screen.getByTestId('timeline-stretch').innerHTML).toBe(before);
  pageWidth(WIDE_WIDTH_IN_PIXELS);
  await settled(() => {
    fireEvent(page, new Event('resize'));
  });
  expect(screen.getByTestId('timeline-stretch').innerHTML).not.toBe(before);
});

test('goes from a fact to its person', async () => {
  openedWindow(WindowName.DATES);
  await openTimeline();
  const [fact] = screen.getAllByTestId('fact-person');
  expect(fact?.dataset.menuTarget).toBe('grandfather');
  await settled(() => fact?.click());
  expect(openWindows().size).toBe(0);
  expect(actions.openPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
});

test('goes from the end of the line to a suggestion', async () => {
  await openTimeline();
  await settled(() => screen.getByRole('button', { name: timelineCopy.suggest }).click());
  expect(openWindows().has(WindowName.TIMELINE)).toBe(false);
  expect(actions.openSuggestion).toHaveBeenCalledOnce();
});

test('offers no suggestion to a guest', async () => {
  document.documentElement.dataset.access = 'guest';
  await openTimeline();
  delete document.documentElement.dataset.access;
  expect(screen.queryByRole('button', { name: timelineCopy.suggest })).toBeNull();
});

test('closes alone with Escape and returns the focus', async () => {
  const opener = pageButton();
  opener.focus();
  openedWindow(WindowName.DATES);
  await openTimeline();
  await settled(() => openedWindow(WindowName.DOCUMENT));
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(openWindows().has(WindowName.TIMELINE)).toBe(true);
  await settled(() => closeWindow(WindowName.DOCUMENT));
  const onEscape = vi.fn<() => void>();
  document.addEventListener('keydown', onEscape, { once: true });
  await settled(() => {
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });
  expect([...openWindows().keys()]).toStrictEqual([WindowName.DATES]);
  expect(onEscape).not.toHaveBeenCalled();
  await waitFor(() => expect(opener).toHaveFocus());
});

test('scrolls while the page behind it stays still', async () => {
  startScrollBlocking();
  coverPage(1);
  await openTimeline();
  await scrollTo(100);
  const scroll = elementOf('timeline-scroll', HTMLElement);
  scroll.style.overflowY = 'auto';
  const wheel = { cancelable: true, deltaY: 10 };
  expect(fireEvent.wheel(scroll, wheel)).toBe(true);
  expect(fireEvent.wheel(document.body, wheel)).toBe(false);
  coverPage(0);
});

test('closes with its button', async () => {
  const timeline = await openTimeline();
  await settled(() => within(timeline).getByTestId('close').click());
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(openWindows().has(WindowName.TIMELINE)).toBe(false);
});

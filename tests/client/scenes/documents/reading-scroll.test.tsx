import { beforeEach, expect, test, vi } from 'vitest';
import type { ReadingScroll } from '#source/client/scenes/documents/reading-view';
import { scrollReading } from '#source/client/scenes/documents/reading-scroll';
import { ScrollGoal } from '#source/client/scenes/documents/reading-view';

const scrollBy = vi.fn<(place: ScrollToOptions) => void>();
const scrollTo = vi.fn<(place: ScrollToOptions) => void>();
const places: ReadonlyMap<string, number> = new Map([
  ['document-end', 512],
  ['near', 50],
  ['far', 200],
  ['tabs', 212],
]);

function elementAt(name: string): HTMLElement {
  const element = document.createElement('p');
  element.dataset.item = name;
  element.dataset.part = name;
  Object.defineProperty(element, 'offsetTop', { value: places.get(name) });
  return element;
}

function scrollerWith(...parts: ReadonlyArray<HTMLElement>): HTMLElement {
  const scroller = document.createElement('div');
  Object.defineProperty(scroller, 'clientHeight', { value: 100 });
  Object.assign(scroller, { scrollBy, scrollTo });
  scroller.append(...parts);
  return scroller;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});

test.each([
  { scroll: { goal: ScrollGoal.END, id: null }, top: 500 },
  { scroll: { goal: ScrollGoal.READING_LINE, id: 'far' }, top: 160 },
  { scroll: { goal: ScrollGoal.SPOKEN, id: 'far' }, top: 176 },
  { scroll: { goal: ScrollGoal.TABS, id: null }, top: 200 },
] satisfies ReadonlyArray<ScrollCase>)('scrolls to $scroll.goal', ({ scroll, top }) => {
  scrollReading(scrollerWith(...[...places.keys()].map((name) => elementAt(name))), scroll);
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: 'smooth', top });
});

test('does not move the text for a spoken line that is on the screen', () => {
  scrollReading(scrollerWith(elementAt('near')), { goal: ScrollGoal.SPOKEN, id: 'near' });
  expect(scrollTo).not.toHaveBeenCalled();
});

test('moves at once for whoever asks for less motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  scrollReading(scrollerWith(elementAt('tabs')), { goal: ScrollGoal.TABS, id: null });
  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'auto', top: 200 });
});

test('leaves the word that was found below the top of the text', () => {
  const text = elementAt('document-summary');
  const word = document.createElement('mark');
  word.dataset.closest = '';
  vi.spyOn(word, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 90, 10, 10));
  text.append(word);
  scrollReading(scrollerWith(text), { goal: ScrollGoal.FOUND, id: 'summary' });
  expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 60 });
});

type ScrollCase = { scroll: ReadingScroll; top: number };

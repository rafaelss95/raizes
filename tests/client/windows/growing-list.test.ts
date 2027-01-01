import { expect, test, vi } from 'vitest';
import type { ListSection } from '#source/client/windows/growing-list';
import { elementOf } from '#source/client/page/dom';
import { GrowingList, plainSection } from '#source/client/windows/growing-list';
import {
  controlOf,
  controlsLike,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';

const LONG_COUNT = 50;
const PAGE_COUNT = 40;
const SECTION_COUNT = 2;
const SHORT_COUNT = 5;
const ends = { data: { listEnd: anyValue } };

function drawnList(afterGrowth: (() => void) | null = null): GrowingList {
  FakeAppearanceObserver.forget();
  showControlsPage({ markup: '<div data-element="list"></div>' });
  const list = new GrowingList(holder, holder, afterGrowth);
  list.draw([sectionOf('long', LONG_COUNT), sectionOf('short', SHORT_COUNT)]);
  return list;
}

function holder(): HTMLElement {
  return elementOf('list', HTMLElement);
}

function rowNames(): ReadonlyArray<string> {
  return controlsLike({ data: { row: anyValue } }).map(({ dataset }) => dataset.row ?? '');
}

function sectionOf(name: string, count: number): ListSection {
  const rows = Array.from(
    { length: count },
    (_row, index) => (): string => `<li data-row="${name}-${String(index)}"></li>`,
  );
  return { closing: '</ul></section>', opening: '<section><ul data-rows>', rows };
}

test('draws one page and the rest as the end comes near', () => {
  const afterGrowth = vi.fn<() => void>();
  drawnList(afterGrowth);
  expect(rowNames()).toHaveLength(PAGE_COUNT);
  FakeAppearanceObserver.last()?.appear(false);
  expect(rowNames()).toHaveLength(PAGE_COUNT);
  FakeAppearanceObserver.last()?.appear(true);
  expect(rowNames()).toHaveLength(LONG_COUNT + SHORT_COUNT);
  expect(rowNames().at(-1)).toBe(`short-${String(SHORT_COUNT - 1)}`);
  expect(controlsLike({ tag: 'section' })).toHaveLength(SECTION_COUNT);
  expect(controlsLike(ends)).toHaveLength(0);
  expect(afterGrowth).toHaveBeenCalledOnce();
});

test('draws everything when asked, and only once', () => {
  const list = drawnList();
  list.drawEverything();
  list.drawEverything();
  expect(new Set(rowNames()).size).toBe(LONG_COUNT + SHORT_COUNT);
  expect(rowNames()).toHaveLength(LONG_COUNT + SHORT_COUNT);
});

test('starts over with another list and leaves out an empty section', () => {
  const list = drawnList();
  list.draw([sectionOf('empty', 0), plainSection('<p>Nobody</p>')]);
  expect(rowNames()).toHaveLength(0);
  expect(controlsLike({ tag: 'section' })).toHaveLength(0);
  expect(controlOf('list').textContent).toBe('Nobody');
  expect(FakeAppearanceObserver.last()?.observed.size).toBe(0);
});

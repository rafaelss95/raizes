import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import { GrowingList } from '#source/client/design-system/growing-list';
import { List } from '#source/client/design-system/list';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { settledAtOnce } from '#tests/client/windows/screen-page';

const LAKE_COUNT = 30;
const PAGE_LENGTH = 40;
const RIVER_COUNT = 70;
const TOTAL_COUNT = LAKE_COUNT + RIVER_COUNT;
const drawRow = vi.fn<(name: string) => void>();
const sections = [sectionOf('lake', LAKE_COUNT), sectionOf('river', RIVER_COUNT)];

function sectionOf(key: string, count: number): GrowingSection {
  return {
    frame: (rows) => <List.Root label={key}>{rows}</List.Root>,
    key,
    rows: Array.from({ length: count }, (_row, index) => () => drawnRow(`${key} ${String(index)}`)),
  };
}

function drawnRow(name: string): ReactNode {
  drawRow(name);
  return <List.Item key={name}>{name}</List.Item>;
}

function shownCount(): number {
  return screen.getAllByRole('listitem').length;
}

beforeEach(() => {
  drawRow.mockClear();
  vi.stubGlobal('IntersectionObserver', FakeAppearanceObserver);
});

test('grows by forty rows at a time and draws each row once', () => {
  render(<GrowingList sections={sections} />);
  expect(shownCount()).toBe(PAGE_LENGTH);
  settledAtOnce(() => FakeAppearanceObserver.last()?.appear(false));
  expect(shownCount()).toBe(PAGE_LENGTH);
  settledAtOnce(() => FakeAppearanceObserver.last()?.appear(true));
  expect(shownCount()).toBe(PAGE_LENGTH + PAGE_LENGTH);
  settledAtOnce(() => FakeAppearanceObserver.last()?.appear(true));
  expect(shownCount()).toBe(TOTAL_COUNT);
  expect(screen.queryByTestId('list-end')).not.toBeInTheDocument();
  expect(drawRow).toHaveBeenCalledTimes(TOTAL_COUNT);
});

test('shows everything when it is asked to', () => {
  render(<GrowingList isComplete sections={sections} />);
  expect(shownCount()).toBe(TOTAL_COUNT);
});

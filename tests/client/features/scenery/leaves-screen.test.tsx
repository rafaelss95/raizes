import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, onTestFinished, test, vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { dropLeaves } from '#source/client/motion/falling-leaves';
import { startFallingLeaves } from '#source/client/motion/leaves-start';
import { elementOf } from '#source/client/page/dom';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const BACKGROUND_LEAF_COUNT = 9;
const HEIGHT_IN_PIXELS = 600;
const LEAF_COUNT = 5;
const SHOWER_IN_MILLISECONDS = 6000;

function backgroundPlace(): HTMLElement {
  return elementOf('falling-leaves', HTMLElement);
}

function leafStyles(): ReadonlyArray<string> {
  return screen.getAllByTestId('falling-leaf').map(({ style }) => style.cssText);
}

async function showLeaves(preference = MotionPreference.FREE): Promise<void> {
  showScreenPage();
  preferMotion(preference);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(HEIGHT_IN_PIXELS);
  const place = backgroundPlace();
  onTestFinished(() => settled(() => leaveRoot(place)));
  await settled(startFallingLeaves);
}

function windows(): HTMLElement {
  return elementOf('windows', HTMLElement);
}

beforeEach(() => vi.restoreAllMocks());

test('drops the leaves over a window and cleans them afterwards', async () => {
  await showLeaves();
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['clearTimeout', 'setTimeout'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  await settled(() => dropLeaves(windows(), LEAF_COUNT));
  const leaves = within(windows()).getAllByTestId('shower-leaf');
  expect(leaves).toHaveLength(LEAF_COUNT);
  await waitFor(() => {
    for (const { style } of leaves) {
      expect(style.transform).toContain(`${String(HEIGHT_IN_PIXELS)}px`);
      expect(style.opacity).toBe('0');
    }
  });
  await settled(() => {
    vi.advanceTimersByTime(SHOWER_IN_MILLISECONDS);
  });
  expect(screen.queryByTestId('leaf-shower')).toBeNull();
});

test('drops them again each time', async () => {
  await showLeaves();
  await settled(() => dropLeaves(windows(), LEAF_COUNT));
  const first = screen.getByTestId('leaf-shower');
  await settled(() => dropLeaves(windows(), LEAF_COUNT));
  expect(screen.getByTestId('leaf-shower')).not.toBe(first);
});

test('drops no leaf for who prefers less motion', async () => {
  await showLeaves(MotionPreference.REDUCED);
  await settled(() => dropLeaves(windows(), LEAF_COUNT));
  expect(screen.queryByTestId('leaf-shower')).toBeNull();
});

test('keeps the same leaves falling behind the tree', async () => {
  await showLeaves();
  const styles = leafStyles();
  expect(styles).toHaveLength(BACKGROUND_LEAF_COUNT);
  expect(new Set(styles).size).toBe(BACKGROUND_LEAF_COUNT);
  await settled(() => leaveRoot(backgroundPlace()));
  await settled(startFallingLeaves);
  expect(leafStyles()).toStrictEqual(styles);
});

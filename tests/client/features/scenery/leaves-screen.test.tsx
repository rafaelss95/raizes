import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, onTestFinished, test, vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { LeafShower } from '#source/client/design-system/falling-leaf';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { showerLeaves } from '#source/client/motion/falling-leaves';
import { startFallingLeaves } from '#source/client/motion/leaves-start';
import { elementOf } from '#source/client/page/dom';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const preference = vi.hoisted(() => ({ isReduced: false }));
vi.mock(import('motion/react'), async (importOriginal) => ({
  ...(await importOriginal()),
  useReducedMotion: (): boolean => preference.isReduced,
}));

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

async function showLeaves(): Promise<void> {
  showScreenPage();
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(HEIGHT_IN_PIXELS);
  const place = backgroundPlace();
  onTestFinished(() => settled(() => leaveRoot(place)));
  await settled(startFallingLeaves);
}

beforeEach(() => {
  vi.restoreAllMocks();
  preference.isReduced = false;
});

test('drops the leaves and cleans them afterwards', async () => {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(HEIGHT_IN_PIXELS);
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['clearTimeout', 'setTimeout'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  render(
    <MotionScope>
      <LeafShower leaves={showerLeaves(LEAF_COUNT)} />
    </MotionScope>,
  );
  const leaves = screen.getAllByTestId('shower-leaf');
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

test('drops no leaf for who prefers less motion', () => {
  preference.isReduced = true;
  render(<LeafShower leaves={showerLeaves(LEAF_COUNT)} />);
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

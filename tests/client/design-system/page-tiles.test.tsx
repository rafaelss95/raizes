import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { PageMove } from '#source/client/design-system/page-flight';
import type { ScreenAnimation } from '#tests/client/support/screen-animations';
import { PageState } from '#source/client/design-system/page-state';
import { PageTiles } from '#source/client/design-system/page-tiles';
import {
  atStart,
  DELAY_IN_MILLISECONDS,
  farAway,
} from '#tests/client/scenes/book-preview/page-travels';
import { animateScreen } from '#tests/client/support/screen-animations';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const HALF_WAY_IN_MILLISECONDS = 400;
const size = { height: 176, width: 124 };
const area = vi.fn<(element: HTMLElement | null) => void>();
const onArrive = vi.fn<(name: string) => void>();
const words = { failure: '', onRetry: onArrive, retryLabel: '', waiting: '' };

function across({ keyframes }: ScreenAnimation): ReadonlyArray<number> {
  const texts = JSON.stringify(keyframes).match(/(?<=translate\()[-\d.e]+/gu) ?? [];
  return texts.map(Number);
}

function flightsOf(animations: ReadonlyArray<ScreenAnimation>): ReadonlyArray<ScreenAnimation> {
  return animations.filter(({ element }) => element.tagName === 'BUTTON');
}

function liftsOf(animations: ReadonlyArray<ScreenAnimation>): ReadonlyArray<ScreenAnimation> {
  return animations.filter(({ element }) => element.tagName === 'CANVAS');
}

function tileAt(move: PageMove): ReactNode {
  return (
    <PageTiles.Tile
      area={area}
      draw={null}
      isAway={false}
      isLeft={false}
      isLocked={false}
      isPile={false}
      label={words.waiting}
      move={move}
      name="page"
      onArrive={onArrive}
      onPress={onArrive}
      size={size}
      state={PageState.READY}
    />
  );
}

beforeEach(() => {
  onArrive.mockReset();
  showScreenPage();
});

test('appears in its place without a flight', () => {
  const animations = animateScreen({ isHeld: true });
  render(tileAt(atStart));
  expect(animations).toHaveLength(0);
  expect(onArrive).toHaveBeenCalledWith('page');
});

test('flies once, lifted, and tells when it arrives', async () => {
  const animations = animateScreen({ isHeld: true });
  const { rerender } = render(tileAt(atStart));
  onArrive.mockReset();
  rerender(tileAt(farAway));
  rerender(tileAt({ ...farAway }));
  const [flight, ...others] = flightsOf(animations);
  expect.assert(flight != null);
  expect(others).toHaveLength(0);
  expect(liftsOf(animations)).toHaveLength(1);
  expect(flight.timing.delay).toBe(DELAY_IN_MILLISECONDS);
  expect(across(flight).at(0)).toBe(0);
  expect(across(flight).at(-1)).toBe(farAway.place.x);
  expect(onArrive).not.toHaveBeenCalled();
  await settled(() => flight.finish());
  expect(onArrive).toHaveBeenCalledOnce();
});

test('turns back from where it is, without waiting or lifting again', async () => {
  const animations = animateScreen({ isHeld: true });
  const { rerender } = render(tileAt(atStart));
  onArrive.mockReset();
  rerender(tileAt(farAway));
  const [first] = flightsOf(animations);
  expect.assert(first != null);
  first.currentTime = DELAY_IN_MILLISECONDS + HALF_WAY_IN_MILLISECONDS;
  rerender(tileAt(atStart));
  const [, second] = flightsOf(animations);
  expect.assert(second != null);
  expect(first.cancel).toHaveBeenCalledOnce();
  expect(second.timing.delay).toBe(0);
  expect(liftsOf(animations)).toHaveLength(1);
  const [start = 0, next = 0] = across(second);
  expect(start).toBeGreaterThan(0);
  expect(start).toBeLessThan(farAway.place.x);
  expect(next).not.toBe(start);
  await settled(() => second.finish());
  expect(onArrive).toHaveBeenCalledOnce();
});

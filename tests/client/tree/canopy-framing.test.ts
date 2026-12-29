import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { canopyFrame, frameWithItems } from '#source/client/tree/canopy-framing';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { sampleFamily } from '#tests/support/sample-family';

const area = { height: 900, isCovered: false, left: 0, top: 0, width: 1400 };

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.view = ViewId.CANOPY;
});

test('fits the direct line inside the area', () => {
  const layout = canopyLayout('child', Reach.DIRECT, ['lago', 'bosque']);
  const frame = canopyFrame(layout, area);
  if (frame == null) {
    throw new TypeError('The sample family has no start person.');
  }
  const left = layout.placedPeople.map((placed) => frame.x + placed.x * frame.scale);
  const top = layout.placedPeople.map((placed) => frame.y + placed.y * frame.scale);
  expect(Math.min(...left)).toBeGreaterThan(0);
  expect(Math.max(...left)).toBeLessThan(area.width);
  expect(Math.min(...top)).toBeGreaterThan(0);
  expect(Math.max(...top)).toBeLessThan(area.height);
});

test('leaves the view still when the new people are already on the screen', () => {
  const layout = canopyLayout('child', Reach.DIRECT, ['lago', 'bosque']);
  const frame = canopyFrame(layout, area);
  const [owner] = layout.placedPeople;
  if (frame == null || owner == null) {
    throw new TypeError('The sample family has no start person.');
  }
  const next = frameWithItems([owner], owner, area, frame);
  expect(next.x).toBeCloseTo(frame.x);
  expect(next.y).toBeCloseTo(frame.y);
});

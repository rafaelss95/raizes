import { beforeEach, expect, test, vi } from 'vitest';
import type { CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import type { ViewTransform } from '#source/client/tree/layout-store';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { measureTextScale } from '#source/client/page/text-scale';
import { canopyFrame, frameWithItems } from '#source/client/tree/canopy-framing';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { sampleFamily } from '#tests/support/sample-family';

const area = { height: 900, isCovered: false, left: 0, top: 0, width: 1400 };

function framedSample(): FramedSample {
  const layout = canopyLayout('child', Reach.DIRECT, ['lago', 'bosque']);
  const frame = canopyFrame(layout, area);
  const [owner] = layout.placedPeople;
  if (frame == null || owner == null) {
    throw new TypeError('The sample family has no start person.');
  }
  return { frame, layout, owner };
}

function measureRootOf(fontSize: string): void {
  vi.stubGlobal('document', { documentElement: {} });
  vi.stubGlobal('getComputedStyle', () => ({ fontSize }));
  measureTextScale();
}

beforeEach(() => {
  measureRootOf('16px');
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.view = ViewId.CANOPY;
});

test('fits the direct line inside the area', () => {
  const { frame, layout } = framedSample();
  const left = layout.placedPeople.map((placed) => frame.x + placed.x * frame.scale);
  const tops = layout.placedPeople.map((placed) => frame.y + placed.y * frame.scale);
  expect(Math.min(...left)).toBeGreaterThan(0);
  expect(Math.max(...left)).toBeLessThan(area.width);
  expect(Math.min(...tops)).toBeGreaterThan(0);
  expect(Math.max(...tops)).toBeLessThan(area.height);
});

test('leaves the view still when the new people are already on the screen', () => {
  const { frame, owner } = framedSample();
  const next = frameWithItems([owner], owner, area, frame);
  expect(next.x).toBeCloseTo(frame.x);
  expect(next.y).toBeCloseTo(frame.y);
});

test('moves the view to reach new people outside the screen', () => {
  const { frame, owner } = framedSample();
  const away = { ...owner, ...placeAt(owner.x + 5000, owner.y) };
  const next = frameWithItems([away], away, area, frame);
  expect(next.scale).toBeCloseTo(frame.scale);
  expect(next.x + away.x * next.scale).toBeLessThan(area.width);
});

test('makes the tree smaller, up to a limit, for a wide group of new people', () => {
  const { frame, owner } = framedSample();
  const away = { ...owner, ...placeAt(owner.x + 9000, owner.y) };
  const next = frameWithItems([owner, away], owner, area, frame);
  expect(next.scale).toBe(Math.min(frame.scale, 0.7));
  const ownerLeft = next.x + owner.x * next.scale;
  expect(ownerLeft).toBeGreaterThan(0);
  expect(ownerLeft).toBeLessThan(area.width);
});

test('does not frame a tree without its start person', () => {
  const { layout } = framedSample();
  expect(canopyFrame({ ...layout, placedPeople: [] }, area)).toBeNull();
});

test('brings the tree closer when the text of the page is larger', () => {
  const { frame } = framedSample();
  measureRootOf('24px');
  expect(framedSample().frame.scale).toBeGreaterThan(frame.scale);
});

type FramedSample = { frame: ViewTransform; layout: CanopyLayout; owner: PlacedPerson };

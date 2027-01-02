import { beforeEach, expect, test, vi } from 'vitest';
import type { Layout } from '#source/client/tree/layout-types';
import { pageAction } from '#source/client/app/page-actions';
import { viewState, ViewId } from '#source/client/app/view-state';
import { selectPerson } from '#source/client/panel/person-panel';
import { cardSize, miniCardSize } from '#source/client/tree/canopy-measures';
import { generationColumnWidth } from '#source/client/tree/generation-bands';
import { currentLayout, viewTransform } from '#source/client/tree/layout-store';
import {
  centerAbovePanel,
  fitAll,
  focusOnPerson,
  focusRoot,
  frameView,
  moveView,
  restoreViewAfterPanel,
  showSelectedPerson,
  viewScale,
} from '#source/client/tree/viewport';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { wideFamily } from '#tests/support/wide-family';

const PANEL_DELAY_IN_MILLISECONDS = 30;
const SETTLED_IN_MILLISECONDS = 600;
const start = { scale: 0.5, ...placeAt(7, 9) };

function drawnLayout(): Layout {
  const layout = currentLayout();
  if (layout == null) {
    throw new TypeError('The tree is not drawn.');
  }
  return layout;
}

function screenPlaceOf(id: string): ScreenPlace {
  const { scale } = viewTransform;
  const place = drawnLayout().positions.get(id);
  return {
    left: viewTransform.x + (place?.x ?? 0) * scale,
    top: viewTransform.y + (place?.y ?? 0) * scale,
  };
}

function resetTransform(): void {
  Object.assign(viewTransform, start);
}

beforeEach(() => {
  openWholePage();
  resetTransform();
});

test('writes the place of the tree, with less detail from afar', () => {
  moveView(3, 1, true);
  const camera = controlOf('camera');
  const world = controlOf('world');
  expect(camera.style.transform).toContain('translate(10px,10px)');
  expect(world.classList.contains('far')).toBe(true);
  expect(camera.classList.contains('still')).toBe(false);
  vi.advanceTimersByTime(SETTLED_IN_MILLISECONDS);
  expect(camera.style.transform).toBe('translate(10px,10px) scale(1)');
  expect(world.style.transform).toBe('scale(0.5)');
  moveView(0, 0, false);
  expect(camera.classList.contains('still')).toBe(true);
  focusOnPerson('father');
  expect(world.classList.contains('far')).toBe(false);
  expect(viewScale()).toBe(0.9);
});

test('puts a person in the middle of the screen', () => {
  focusOnPerson('stranger');
  expect(viewTransform).toStrictEqual(start);
  focusOnPerson('father');
  const { left, top } = screenPlaceOf('father');
  expect(left).toBeGreaterThan(0);
  expect(left).toBeLessThan(500);
  expect(top).toBeGreaterThan(0);
  expect(top).toBeLessThan(600);
});

test.each([
  { middle: 175, width: 730 },
  { middle: 640, width: 1280 },
])('leaves the person clear of the panel in $width pixels', ({ middle, width }) => {
  Object.assign(controlOf('viewport').bounds, { width });
  Object.assign(controlOf('person-panel'), { hidden: false, offsetWidth: 370 });
  focusOnPerson('father');
  const { left } = screenPlaceOf('father');
  expect(left + (cardSize.width / 2) * viewTransform.scale).toBeCloseTo(middle);
});

test('fits the whole tree inside the screen', () => {
  fitAll();
  const { worldHeight, worldWidth } = drawnLayout();
  const { scale } = viewTransform;
  const column = generationColumnWidth(scale);
  expect(column).toBeGreaterThan(0);
  expect(viewTransform.x).toBeGreaterThanOrEqual(column);
  expect(viewTransform.x * 2 + worldWidth * scale).toBeCloseTo(1000 + column);
  expect(viewTransform.y * 2 + worldHeight * scale).toBeCloseTo(540);
  viewState.view = ViewId.FAMILY;
  openWholePage({ search: '?view=family' });
  fitAll();
  expect(viewTransform.scale).toBe(1.1);
});

test('waits for a screen with a size', () => {
  Object.assign(controlOf('viewport').bounds, { height: 0 });
  fitAll();
  expect(viewTransform).toStrictEqual(start);
});

test('goes back to the start person, unless the tree does not have them', () => {
  viewState.rootId = 'stranger';
  focusRoot();
  expect(viewTransform).toStrictEqual(start);
  viewState.rootId = 'child';
  focusRoot();
  expect(viewTransform).not.toStrictEqual(start);
});

test('frames the selected person instead of the start person', () => {
  viewState.selectedId = 'grandfather';
  frameView();
  const ofPerson = { ...viewTransform };
  viewState.selectedId = null;
  frameView();
  expect(viewTransform).not.toStrictEqual(ofPerson);
  viewState.view = ViewId.GENERATIONS;
  resetTransform();
  frameView();
  expect(viewTransform).toStrictEqual(start);
});

test('puts the person above the panel of a phone and restores the view after it', () => {
  openWholePage({ isPhone: true });
  controlOf('person-panel').offsetHeight = 300;
  focusOnPerson('father');
  const before = { ...viewTransform };
  selectPerson('father');
  vi.advanceTimersByTime(PANEL_DELAY_IN_MILLISECONDS);
  expect(viewTransform.y).toBeCloseTo(before.y - 150);
  selectPerson('grandfather');
  vi.advanceTimersByTime(PANEL_DELAY_IN_MILLISECONDS);
  restoreViewAfterPanel();
  expect(viewTransform).toStrictEqual(before);
});

test('keeps the view that the visitor moved after the panel opened', () => {
  openWholePage({ isPhone: true });
  focusOnPerson('father');
  selectPerson('father');
  vi.advanceTimersByTime(PANEL_DELAY_IN_MILLISECONDS);
  moveView(5, 5, false);
  Object.assign(viewTransform, placeAt(1, 0));
  const moved = { ...viewTransform };
  restoreViewAfterPanel();
  expect(viewTransform).toStrictEqual(moved);
  restoreViewAfterPanel();
  expect(viewTransform).toStrictEqual(moved);
});

test('does not move for a closed panel or a person closed in the meantime', () => {
  centerAbovePanel('father');
  expect(viewTransform).toStrictEqual(start);
  openWholePage({ isPhone: true });
  selectPerson('father');
  showSelectedPerson();
  viewState.selectedId = null;
  pageAction('renderPanel')();
  resetTransform();
  vi.advanceTimersByTime(PANEL_DELAY_IN_MILLISECONDS);
  expect(viewTransform).toStrictEqual(start);
});

test('moves the fan only when the panel hides the person', () => {
  openWholePage({ isPhone: true, search: '?view=fan' });
  Object.assign(viewTransform, { scale: 1, ...placeAt(0, 0) });
  controlOf('person-panel').hidden = false;
  centerAbovePanel('father');
  expect(viewTransform.x).toBe(0);
  Object.assign(viewTransform, placeAt(5000, 0));
  centerAbovePanel('father');
  expect(viewTransform.x).toBeLessThan(1000);
});

test('puts a small card of the lines in the middle of the screen', () => {
  openWholePage({ family: wideFamily, search: '?view=lines' });
  focusOnPerson('line-8');
  const { top } = screenPlaceOf('line-8');
  expect(top + (miniCardSize.height / 2) * viewTransform.scale).toBeCloseTo(300);
});

type ScreenPlace = { left: number; top: number };

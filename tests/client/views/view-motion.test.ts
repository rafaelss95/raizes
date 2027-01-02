import { expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { viewState, ViewId } from '#source/client/app/view-state';
import { LinkLevel } from '#source/client/family/link-level';
import { viewTransform } from '#source/client/tree/layout-store';
import { captureFaces } from '#source/client/views/faces';
import { switchView } from '#source/client/views/switch-view';
import { enterView, redrawWithMotion } from '#source/client/views/view-motion';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWithPerson } from '#tests/support/scene-family';

const FLIGHT_IN_MILLISECONDS = 1090;
const SHIFT_IN_PIXELS = 500;

function ghosts(): ReadonlyArray<FakeElement> {
  return controlsLike({ inside: { part: 'ghosts' }, part: 'ghost' });
}

test('flies the faces that both views show', () => {
  openWholePage();
  switchView(ViewId.FAMILY);
  expect(ghosts().map(({ textContent }) => textContent)).toContain('BL');
  vi.advanceTimersByTime(FLIGHT_IN_MILLISECONDS);
  expect(ghosts()).toHaveLength(0);
});

test.each([ViewId.CANOPY, ViewId.GENERATIONS, ViewId.FAN])(
  'flies from the family to %s',
  (view) => {
    openWholePage({ search: '?view=family' });
    switchView(view);
    expect(ghosts().length).toBeGreaterThan(1);
  },
);

test('flies from the fan to the tree', () => {
  openWholePage({ search: '?view=fan' });
  expect([...captureFaces().keys()]).toContain('child');
  switchView(ViewId.LINES);
  expect(ghosts().length).toBeGreaterThan(1);
});

test('leaves out the faces outside the screen', () => {
  openWholePage();
  const picture = controlLike({
    inside: { data: { id: 'father' }, inside: 'world' },
    part: 'avatar',
  });
  picture.bounds = { ...picture.bounds, top: 5000 };
  const faces = captureFaces();
  expect(faces.has('father')).toBe(false);
  expect(faces.has('child')).toBe(true);
  Object.assign(controlOf('viewport').bounds, { width: 0 });
  expect(captureFaces().size).toBe(0);
});

test('unfolds the fan when no face flies', () => {
  openWholePage({ search: '?view=fan' });
  enterView();
  expect(
    controlLike({ data: { quarters: anyValue }, inside: 'world' }).animate.mock.lastCall,
  ).toBeDefined();
  expect(
    controlLike({ inside: 'fan-families', role: 'button' }).animate.mock.lastCall,
  ).toBeDefined();
});

test('reveals the family when no face flies', () => {
  openWholePage({ search: '?view=family' });
  enterView();
  expect(
    controlLike({ inside: 'reading-pane', part: 'portrait' }).classList.contains('entering'),
  ).toBe(true);
});

test('changes the view at once for who prefers less motion', () => {
  openWholePage({ isMotionReduced: true });
  switchView(ViewId.FAMILY);
  expect(ghosts()).toHaveLength(0);
});

test('flies the faces to what a search of the filters finds', () => {
  openWholePage();
  redrawWithMotion(() => {
    viewState.confirmations = [LinkLevel.PROBABLE];
  });
  expect(personIdsIn({ inside: 'world', part: 'card' })).not.toContain('grandfather');
  expect(ghosts().map(({ textContent }) => textContent)).toContain('AL');
});

test('keeps the tree in its place while the filters only hide or show people', () => {
  openWholePage();
  redrawWithMotion(() => {
    viewState.branches = ['bosque'];
  });
  expect(personIdsIn({ inside: 'world', part: 'card' })).not.toContain('grandfather');
  expect(ghosts()).toHaveLength(0);
});

test('takes the face of an ancestor of both sides from the sector on the screen', () => {
  openWholePage({
    family: familyWithPerson('mother', { father: 'grandfather' }),
    search: '?view=fan',
  });
  Object.assign(viewTransform, placeAt(viewTransform.x + SHIFT_IN_PIXELS, viewTransform.y));
  expect(captureFaces().get('grandfather')?.x).toBeGreaterThan(SHIFT_IN_PIXELS);
});

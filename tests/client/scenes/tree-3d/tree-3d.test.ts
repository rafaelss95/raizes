import { beforeEach, expect, test, vi } from 'vitest';
import { setRootPerson } from '#source/client/app/open-person';
import { pageAction } from '#source/client/app/page-actions';
import { viewState, ViewId } from '#source/client/app/view-state';
import { changeFilter } from '#source/client/controls/filter-changes';
import { messageState } from '#source/client/controls/message-state';
import { setFamily } from '#source/client/family/family-store';
import {
  cameraBetween,
  cameraView,
  nearestAngle,
  onScreen,
  openingCamera,
  wholeView,
} from '#source/client/scenes/tree-3d/camera';
import { limbMesh } from '#source/client/scenes/tree-3d/limb-mesh';
import { currentTree, isTreeShown } from '#source/client/scenes/tree-3d/open-tree';
import { skies, skyAt } from '#source/client/scenes/tree-3d/sky';
import { chooseInTree } from '#source/client/scenes/tree-3d/tree-flight';
import { treeLights } from '#source/client/scenes/tree-3d/tree-lights';
import { personSpots, shownNames } from '#source/client/scenes/tree-3d/tree-names';
import { buildTree3D, peopleInTree3D } from '#source/client/scenes/tree-3d/tree-shape';
import { deviceLimitText } from '#source/client/texts/tree-3d-texts';
import { switchView } from '#source/client/views/switch-view';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { GraphicsCheck } from '#tests/client/scenes/fakes/fake-graphics';
import {
  drawOneFrame,
  openedTree,
  openGrownTree,
  openTree,
} from '#tests/client/scenes/fakes/opened-tree';
import { sampleFamily } from '#tests/support/sample-family';

const CORNER_VALUE_COUNT = 12;
const DIMENSION_COUNT = 3;
const GROWN_SPARE = 2;
const HALF = 0.5;
const HALF_NAME_IN_PIXELS = 40;
const LIGHT_VALUE_COUNT = 8;
const SECOND_IN_MILLISECONDS = 1000;
const THREE_QUARTERS = 1.5;
const screen = { height: 800, width: 1200 };

beforeEach(() => setFamily(sampleFamily));

function grownScene(): GrownScene {
  const tree = buildTree3D('child');
  const camera = { ...wholeView(tree, screen), turn: 0 };
  const view = cameraView(camera, screen.width / screen.height);
  return {
    camera,
    chosen: null,
    clock: 1,
    growth: tree.growthEnd + GROWN_SPARE,
    hiddenIds: new Set(),
    screen,
    tree,
    view,
  };
}

test('places each person only once', () => {
  const ids = buildTree3D('child').people.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(new Set(ids)).toStrictEqual(peopleInTree3D('child'));
  expect(ids).toContain('grandfather');
});

test('grows the same tree every time', () =>
  expect(buildTree3D('child')).toStrictEqual(buildTree3D('child')));

test('grows the ancestors after the root person', () => {
  const { growthEnd, people } = buildTree3D('child');
  const times = new Map(people.map(({ id, time }) => [id, time]));
  const order = [times.get('child'), times.get('father'), times.get('grandfather'), growthEnd];
  expect(order).toStrictEqual(order.toSorted((one = 0, other = 0) => one - other));
  expect(new Set(order).size).toBe(order.length);
});

test('writes twelve finite values for each corner of the limbs', () => {
  const values = limbMesh(buildTree3D('child'));
  expect(values.length % CORNER_VALUE_COUNT).toBe(0);
  expect(values.every((value) => Number.isFinite(value))).toBe(true);
});

test('shows the target in the middle of the screen', () => {
  const view = cameraView(openingCamera, screen.width / screen.height);
  const point = onScreen(view.projection, openingCamera.target, screen);
  expect(point.x).toBeCloseTo(screen.width * HALF);
  expect(point.y).toBeCloseTo(screen.height * HALF);
});

test('moves the camera between two places', () => {
  const far = { ...openingCamera, rise: 1 };
  const { rise } = cameraBetween(openingCamera, far, HALF);
  expect(rise).toBeCloseTo((openingCamera.rise + 1) * HALF);
});

test('turns by the shortest way', () =>
  expect(nearestAngle(0, Math.PI * THREE_QUARTERS)).toBeCloseTo(-Math.PI * HALF));

test('puts the farther people first and the names without crossing', () => {
  const spots = personSpots(grownScene());
  const depths = spots.map(({ depth }) => depth);
  expect(depths).toStrictEqual(depths.toSorted((one, other) => other - one));
  const names = shownNames(spots, () => HALF_NAME_IN_PIXELS);
  expect([...names.values()].some(({ isShown }) => isShown)).toBe(true);
});

test('lights the fireflies only when it is dark', () => {
  const scene = grownScene();
  const nightFrames = treeLights({ ...scene, warmth: 1 });
  expect(nightFrames.length).toBeGreaterThan(treeLights({ ...scene, warmth: 0 }).length);
  expect(nightFrames.length % LIGHT_VALUE_COUNT).toBe(0);
});

test('changes the sky with the hour', () => {
  expect(skyAt(new Date('2026-01-01T12:00'))).toBe(skies.day);
  expect(skyAt(new Date('2026-01-01T23:00'))).not.toBe(skies.day);
});

test('grows the tree and shows how to move it at the end', () => {
  openTree();
  expect(isTreeShown()).toBe(true);
  expect(controlOf('tree-3d').classList.contains('daytime')).toBe(true);
  expect(controlOf('tree-3d-hint').classList.contains('visible')).toBe(false);
  drawOneFrame();
  vi.advanceTimersByTime(openedTree().tree.growthEnd * SECOND_IN_MILLISECONDS);
  expect(controlOf('tree-3d-hint').classList.contains('visible')).toBe(true);
  expect(FakeCanvas.graphics.calls).toContain('drawArraysInstanced');
});

test('opens on a person with the tree already grown', () => {
  const { chosen, growth, tree } = openTree({ id: 'father' });
  expect(chosen?.id).toBe('father');
  expect(growth).toBe(tree.growthEnd);
});

test('shows the details of who is not on the tree', () => {
  expect(peopleInTree3D('child').has('stepmother')).toBe(false);
  expect(openTree({ id: 'stepmother' }).chosen).toBeNull();
  expect(viewState.selectedId).toBe('stepmother');
  pageAction('openPerson')('father');
  expect(viewState.selectedId).toBeNull();
  expect(openedTree().chosen?.id).toBe('father');
});

test('draws the grown tree once for who prefers less motion', () => {
  const { request, spots } = openTree({ id: 'father', isMotionReduced: true });
  expect(spots.length).toBeGreaterThan(0);
  expect(request).toBe(0);
  expect(controlOf('tree-3d-caption').hidden).toBe(false);
});

test('frees the canvas when the view changes', () => {
  openGrownTree();
  const canvas = controlLike({ data: { element: 'tree-scene' }, inside: 'tree-3d' });
  switchView(ViewId.MAP, true);
  controlOf('tree-3d').fire('resize');
  expect(isTreeShown()).toBe(false);
  expect(FakeCanvas.graphics.calls).toContain('loseContext');
  expect(controlLike({ data: { element: 'tree-scene' }, inside: 'tree-3d' })).not.toBe(canvas);
  controlOf('tree-3d').fire('resize');
  expect(currentTree()).toBeNull();
});

test('keeps its tree when it comes back at once', () => {
  const opened = openGrownTree();
  switchView(ViewId.FAN, true);
  switchView(ViewId.TREE_3D, true);
  expect(openedTree()).toBe(opened);
  expect(FakeCanvas.graphics.calls).not.toContain('loseContext');
});

test('grows another tree for another start person', () => {
  const opened = openGrownTree();
  setRootPerson('father');
  expect(openedTree()).not.toBe(opened);
  expect(openedTree().tree.people.at(0)?.id).toBe('father');
});

test('shows only the people of the chosen branches', () => {
  openGrownTree();
  changeFilter(() => {
    viewState.branches = ['lago'];
  });
  const { hiddenIds } = openedTree();
  expect(hiddenIds.has('mother')).toBe(true);
  expect(hiddenIds.has('father')).toBe(false);
  pageAction('openPerson')('mother');
  expect(openedTree().hiddenIds.size).toBe(0);
  expect(openedTree().chosen?.id).toBe('mother');
});

test('follows the person of the address, and the back button', () => {
  const { history } = openWholePage({ search: '?tree-3d=father' });
  expect(history.address.search).toBe('?view=3d&person=father');
  expect(openedTree().chosen?.id).toBe('father');
  chooseInTree('mother');
  expect(history.address.search).toBe('?view=3d&person=mother');
  history.go(-1);
  vi.advanceTimersByTime(SECOND_IN_MILLISECONDS);
  expect(openedTree().chosen?.id).toBe('father');
});

test('opens the details over the tree from the address', () => {
  openWholePage({ search: '?view=3d&person=father&details' });
  expect(viewState.selectedId).toBe('father');
  expect(openedTree().chosen?.id).toBe('father');
});

test.each(Object.values(GraphicsCheck))('says when the device fails to %s', (failingCheck) => {
  openWholePage();
  FakeCanvas.graphics.failingCheck = failingCheck;
  switchView(ViewId.TREE_3D, true);
  expect(isTreeShown()).toBe(false);
  expect(viewState.view).toBe(ViewId.CANOPY);
  expect(messageState.current().notice.text).toBe(deviceLimitText(DIMENSION_COUNT));
});

test('says when the device has no 3D graphics', () => {
  openWholePage();
  FakeCanvas.failingKind = 'webgl2';
  switchView(ViewId.TREE_3D, true);
  expect(messageState.current().notice.text).toBe(deviceLimitText(DIMENSION_COUNT));
});

type GrownScene = Parameters<typeof personSpots>[0];

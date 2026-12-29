import { beforeEach, expect, test } from 'vitest';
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
import { skies, skyAt } from '#source/client/scenes/tree-3d/sky';
import { treeLights } from '#source/client/scenes/tree-3d/tree-lights';
import { personSpots, shownNames } from '#source/client/scenes/tree-3d/tree-names';
import { buildTree3D, peopleInTree3D } from '#source/client/scenes/tree-3d/tree-shape';
import { sampleFamily } from '#tests/support/sample-family';

const CORNER_VALUE_COUNT = 12;
const GROWN_SPARE = 2;
const HALF = 0.5;
const HALF_NAME_IN_PIXELS = 40;
const LIGHT_VALUE_COUNT = 8;
const THREE_QUARTERS = 1.5;
const screen = { height: 800, width: 1200 };

beforeEach(() => {
  setFamily(sampleFamily);
});

function grownScene(): GrownScene {
  const tree = buildTree3D('child');
  const camera = { ...wholeView(tree, screen), turn: 0 };
  const view = cameraView(camera, screen.width / screen.height);
  return {
    camera,
    chosen: null,
    clock: 1,
    growth: tree.growthEnd + GROWN_SPARE,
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

test('grows the same tree every time', () => {
  expect(buildTree3D('child')).toStrictEqual(buildTree3D('child'));
});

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

test('turns by the shortest way', () => {
  expect(nearestAngle(0, Math.PI * THREE_QUARTERS)).toBeCloseTo(-Math.PI * HALF);
});

test('puts the farther people first and the names without crossing', () => {
  const spots = personSpots(grownScene());
  const depths = spots.map(({ depth }) => depth);
  expect(depths).toStrictEqual(depths.toSorted((one, other) => other - one));
  const names = shownNames(spots, () => HALF_NAME_IN_PIXELS);
  expect([...names.values()].some(({ isShown }) => isShown)).toBe(true);
});

test('lights the fireflies only when it is dark', () => {
  const scene = grownScene();
  const night = treeLights({ ...scene, warmth: 1 });
  expect(night.length).toBeGreaterThan(treeLights({ ...scene, warmth: 0 }).length);
  expect(night.length % LIGHT_VALUE_COUNT).toBe(0);
});

test('changes the sky with the hour', () => {
  expect(skyAt(new Date('2026-01-01T12:00'))).toBe(skies.day);
  expect(skyAt(new Date('2026-01-01T23:00'))).not.toBe(skies.day);
});

type GrownScene = Parameters<typeof personSpots>[0];

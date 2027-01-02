import { expect, test } from 'vitest';
import { forgetTree, treeLook } from '#source/client/scenes/tree-3d/open-tree';
import { chooseInTree, flyTo, runTree } from '#source/client/scenes/tree-3d/tree-flight';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  openedTree,
  openGrownTree,
  openTree,
  passFrames,
} from '#tests/client/scenes/fakes/opened-tree';

const FLIGHT_IN_MILLISECONDS = 2000;
const REST_IN_MILLISECONDS = 5500;
const SLOW_FRAME_IN_MILLISECONDS = 100;

test('flies to the chosen person and back to the whole tree', () => {
  openGrownTree();
  const whole = openedTree().camera;
  chooseInTree('grandfather');
  passFrames(FLIGHT_IN_MILLISECONDS);
  expect(openedTree().flight).toBeNull();
  expect(openedTree().camera.distance).toBeLessThan(whole.distance);
  chooseInTree(null);
  passFrames(FLIGHT_IN_MILLISECONDS);
  expect(openedTree().camera.distance).toBeCloseTo(whole.distance);
});

test('ignores a person that the tree does not have', () => {
  openGrownTree({ id: 'father' });
  chooseInTree('stranger');
  expect(openedTree().chosen?.id).toBe('father');
});

test('arrives at once for who prefers less motion', () => {
  openTree({ isMotionReduced: true });
  const { spots } = openedTree();
  chooseInTree('father');
  expect(openedTree().spots).not.toStrictEqual(spots);
  expect(openedTree().flight).toBeNull();
  expect(openedTree().camera.distance).toBe(5);
});

test('turns slowly when nobody touches it', () => {
  openGrownTree();
  const { turn } = openedTree().camera;
  passFrames(REST_IN_MILLISECONDS);
  expect(openedTree().camera.turn).toBeGreaterThan(turn);
});

test('draws with fewer pixels when the frames are slow', () => {
  const tree = openTree();
  const { sharpness } = tree;
  let now = tree.lastFrameAt;
  for (let frame = 0; frame < 100; frame += 1) {
    now += SLOW_FRAME_IN_MILLISECONDS;
    runTree(now);
  }
  expect(tree.sharpness).toBeLessThan(sharpness);
  expect(tree.sharpness).toBe(1);
});

test('does nothing while the tree is closed', () => {
  openWholePage();
  forgetTree();
  const look = treeLook.current();
  flyTo({ turn: 1 }, 1);
  chooseInTree('father');
  runTree(0);
  expect(treeLook.current()).toBe(look);
});

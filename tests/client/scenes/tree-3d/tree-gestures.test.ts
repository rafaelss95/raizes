import { expect, test, vi } from 'vitest';
import { viewState, ViewId } from '#source/client/app/view-state';
import { holdTree, personInTree } from '#source/client/context-menu/tree-touch';
import { currentTree, isTreeShown } from '#source/client/scenes/tree-3d/open-tree';
import { switchView } from '#source/client/views/switch-view';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import {
  fingerOnTree,
  openedTree,
  openGrownTree,
  openTree,
  placeOnTree,
  treeNames,
} from '#tests/client/scenes/fakes/opened-tree';

const corner = { x: 5000, y: 5000 };

function pressTreeKey(key: string): void {
  controlOf('tree-3d').fire('keydown', { key });
}

function tapTree(id: string | null): void {
  const place = id == null ? corner : placeOnTree(id);
  fingerOnTree('pointerdown', place);
  fingerOnTree('pointerup', place);
}

test('finds the person under a point', () => {
  openGrownTree();
  const { x, y } = placeOnTree('child');
  const canvas = treeNames();
  expect.assert(canvas instanceof Element);
  expect(personInTree(canvas, x, y)).toBe('child');
  expect(personInTree(canvas, corner.x, corner.y)).toBeNull();
  expect(personInTree(document.body, x, y)).toBeNull();
});

test('chooses a person with a tap and forgets them with another', () => {
  openGrownTree();
  tapTree('child');
  expect(controlOf('tree-3d-caption').hidden).toBe(false);
  expect(controlOf('tree-3d-name').textContent).toBe('Ana Clara do Bosque Lago');
  tapTree(null);
  expect(controlOf('tree-3d-caption').hidden).toBe(true);
  tapTree(null);
  expect(openedTree().chosen).toBeNull();
});

test('does not choose with the right button, a canceled touch or a held one', () => {
  openGrownTree();
  const place = placeOnTree('child');
  fingerOnTree('pointerdown', place, { button: 2 });
  fingerOnTree('pointerup', place);
  fingerOnTree('pointerdown', place);
  fingerOnTree('pointercancel', place);
  fingerOnTree('pointerdown', place);
  holdTree();
  fingerOnTree('pointermove', corner);
  fingerOnTree('pointerup', place);
  expect(openedTree().chosen).toBeNull();
});

test('turns the tree with a finger and lets it spin', () => {
  openGrownTree();
  const { rise, turn } = openedTree().camera;
  fingerOnTree('pointerdown', { x: 100, y: 100 });
  fingerOnTree('pointermove', { x: 102, y: 100 });
  expect(openedTree().camera.turn).toBe(turn);
  fingerOnTree('pointermove', { x: 160, y: 130 });
  fingerOnTree('pointerup', { x: 160, y: 130 });
  expect(openedTree().camera.turn).toBeLessThan(turn);
  expect(openedTree().camera.rise).toBeGreaterThan(rise);
  expect(openedTree().spinSpeed).toBeLessThan(0);
});

test('stops the spin when the finger rests before it leaves', () => {
  openGrownTree();
  fingerOnTree('pointerdown', { x: 100, y: 100 });
  fingerOnTree('pointermove', { x: 160, y: 100 });
  vi.advanceTimersByTime(200);
  fingerOnTree('pointerup', { x: 160, y: 100 });
  expect(openedTree().spinSpeed).toBe(0);
});

test('comes closer with two fingers', () => {
  openGrownTree();
  const { distance } = openedTree().camera;
  fingerOnTree('pointerdown', { x: 100, y: 100 });
  fingerOnTree('pointerdown', { x: 200, y: 100 }, { pointerId: 2 });
  fingerOnTree('pointermove', { x: 250, y: 100 }, { pointerId: 2 });
  expect(openedTree().camera.distance).toBeCloseTo((distance * 100) / 150);
  fingerOnTree('pointerdown', { x: 50, y: 50 }, { pointerId: 3 });
  fingerOnTree('pointermove', { x: 60, y: 60 }, { pointerId: 3 });
  for (const pointerId of [1, 2, 3]) {
    fingerOnTree('pointerup', corner, { pointerId });
  }
  expect(openedTree().chosen).toBeNull();
});

test('comes closer and goes away with the wheel, up to a limit', () => {
  openGrownTree();
  const { distance } = openedTree().camera;
  treeNames().fire('wheel', { deltaY: -100 });
  expect(openedTree().camera.distance).toBeLessThan(distance);
  treeNames().fire('wheel', { deltaY: -10_000 });
  expect(openedTree().camera.distance).toBe(1.5);
  treeNames().fire('wheel', { deltaY: 10_000 });
  expect(openedTree().camera.distance).toBeGreaterThan(distance);
});

test('moves with the keyboard', () => {
  openGrownTree();
  const before = openedTree().camera;
  pressTreeKey('ArrowRight');
  expect(openedTree().camera.turn).toBeCloseTo(before.turn + 0.14);
  pressTreeKey('ArrowUp');
  expect(openedTree().camera.rise).toBeCloseTo(before.rise + 0.08);
  pressTreeKey('+');
  expect(openedTree().camera.distance).toBeCloseTo(before.distance * 0.88);
  const after = openedTree().camera;
  pressTreeKey('a');
  expect(openedTree().camera).toBe(after);
});

test('leaves the person with Escape and keeps the tree', () => {
  openGrownTree({ id: 'father' });
  pressTreeKey('Escape');
  expect(openedTree().chosen).toBeNull();
  pressTreeKey('Escape');
  expect(isTreeShown()).toBe(true);
});

test('answers no finger after the view changes', () => {
  openGrownTree();
  switchView(ViewId.FAN, true);
  controlOf('tree-3d').fire('resize');
  fingerOnTree('pointerdown', corner);
  fingerOnTree('pointermove', corner);
  fingerOnTree('pointerup', corner);
  expect(currentTree()).toBeNull();
});

test('answers the buttons of the caption', () => {
  openGrownTree({ id: 'father' });
  controlOf('tree-3d-all').click();
  expect(openedTree().chosen).toBeNull();
  controlOf('tree-3d-person').click();
  expect(viewState.selectedId).toBeNull();
  tapTree('child');
  controlOf('tree-3d-person').click();
  expect(viewState.selectedId).toBe('child');
});

test('draws at once each change for who prefers less motion', () => {
  const tree = openTree({ isMotionReduced: true });
  const { spots } = tree;
  pressTreeKey('ArrowLeft');
  expect(tree.spots).not.toBe(spots);
  const turned = tree.spots;
  controlOf('tree-3d').fire('resize');
  expect(tree.spots).not.toBe(turned);
});

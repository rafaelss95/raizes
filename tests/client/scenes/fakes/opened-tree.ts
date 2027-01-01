import { vi } from 'vitest';
import type { OpenTree } from '#source/client/scenes/tree-3d/open-tree';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { pageAction } from '#source/client/app/page-actions';
import { ViewId } from '#source/client/app/view-state';
import { wholeView } from '#source/client/scenes/tree-3d/camera';
import { currentTree, treeScreen } from '#source/client/scenes/tree-3d/open-tree';
import { MissingElementError } from '#source/errors/missing-element-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike } from '#tests/client/controls/fakes/controls-page';

const FRAME_IN_MILLISECONDS = 16;
const SPARE_GROWTH_IN_SECONDS = 2;

export function drawOneFrame(): void {
  vi.stubGlobal('requestAnimationFrame', vi.fn<() => number>());
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
}

export function fingerOnTree(
  type: string,
  { x, y }: TreePlace,
  details: Readonly<Record<string, unknown>> = {},
): void {
  const event = { button: 0, clientX: x, clientY: y, pointerId: 1, type, ...details };
  treeNames().fire(type, event);
}

export function openedTree(): OpenTree {
  const tree = currentTree();
  if (tree == null) {
    throw new MissingElementError('tree-3d');
  }
  return tree;
}

export function openTree({ id = null, ...look }: OpenTreeLook = {}): OpenTree {
  openWholePage(look);
  if (id == null) {
    pageAction('switchView')(ViewId.TREE_3D, true);
  } else {
    pageAction('openTree3D')(id);
  }
  return openedTree();
}

export function openGrownTree(look: OpenTreeLook = {}): OpenTree {
  const opened = openTree(look);
  const { chosen, tree } = opened;
  opened.growth = tree.growthEnd + SPARE_GROWTH_IN_SECONDS;
  if (chosen == null) {
    opened.camera = { ...wholeView(tree, treeScreen()), turn: 0 };
    opened.flight = null;
  }
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  return opened;
}

export function placeOnTree(id: string): TreePlace {
  const spot = openedTree().spots.find(({ person }) => person.id === id);
  const { left, top } = treeNames().getBoundingClientRect();
  return { x: (spot?.x ?? 0) + left, y: (spot?.y ?? 0) + top };
}

export function treeNames(): FakeElement {
  return controlLike({ data: { element: 'tree-names' }, inside: 'tree-3d' });
}

type ChosenPerson = { id?: string | null };

type OpenTreeLook = ChosenPerson & WholePageLook;

type TreePlace = { x: number; y: number };

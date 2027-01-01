import { beforeEach, expect, test, vi } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { LimbPart } from '#source/client/tree/canopy-types';
import { twinFamily } from '#tests/support/twin-family';

const branches = ['lago', 'bosque'];

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  viewState.branches = branches;
  viewState.view = ViewId.CANOPY;
  chosenBuds().clear();
});

function lastLine({ limbs }: CanopyLayout, id: string): ReadonlyArray<Point> {
  const limb = limbs.findLast(({ childId, part }) => childId === id && part !== LimbPart.FORK);
  return limb?.points.slice(-2) ?? [];
}

test('opens the lines of two twins from one point', () => {
  setFamily(twinFamily());
  const layout = canopyLayout('father', Reach.COMPLETE, branches);
  const [fork, end] = lastLine(layout, 'child');
  const [otherFork, otherEnd] = lastLine(layout, 'half');
  expect(fork).toStrictEqual(otherFork);
  const middle = (Number(end?.x) + Number(otherEnd?.x)) / 2;
  expect(fork?.x).toBe(middle);
});

test('opens the line of a twin from the trunk of the other', () => {
  setFamily(twinFamily());
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  const root = layout.placedPeople.find(({ id }) => id === 'child');
  const [fork, end] = lastLine(layout, 'half');
  expect(fork?.x).toBe(root?.x);
  expect(end?.x).not.toBe(root?.x);
});

test('keeps the square line of siblings who are not twins', () => {
  setFamily(twinFamily({ half: { birth: '03/03/2003' } }));
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  const line = layout.limbs.findLast(({ childId }) => childId === 'half');
  expect(line?.points.length).toBeGreaterThan(3);
});

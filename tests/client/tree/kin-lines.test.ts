import { beforeEach, expect, test, vi } from 'vitest';
import type { UnionMark } from '#source/client/tree/couples';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { KinLine, kinLineOf } from '#source/client/family/kin-couples';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { unionMarks } from '#source/client/tree/couples';
import { kinLines } from '#source/client/tree/kin-lines';
import { familyOfCousins } from '#tests/support/shared-ancestors';

function isKinSignBetweenCards({ firstId, isBetweenCards, secondId }: UnionMark): boolean {
  return isBetweenCards && kinLineOf(firstId, secondId) !== KinLine.NONE;
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  viewState.branches = ['lago', 'bosque'];
  chosenBuds().clear();
  setFamily(familyOfCousins());
});

test.each([ViewId.CANOPY, ViewId.LINES])('draws one double line for the cousins in %s', (view) => {
  viewState.view = view;
  const layout = canopyLayout('child', Reach.DIRECT, viewState.branches);
  const [line, ...others] = kinLines(layout);
  expect(others).toStrictEqual([]);
  expect(line?.kinLine).not.toBe(KinLine.NONE);
});

test('leaves the double line of touching cards to its sign', () => {
  viewState.view = ViewId.CANOPY;
  const layout = canopyLayout('father', Reach.DIRECT, viewState.branches);
  expect(kinLines(layout)).toStrictEqual([]);
  expect(unionMarks(layout).some((mark) => isKinSignBetweenCards(mark))).toBe(true);
});

import { beforeEach, expect, test, vi } from 'vitest';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { avatarTop, budHeight } from '#source/client/tree/canopy-measures';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { framedIds, FRAME_REACH_IN_PIXELS } from '#source/client/tree/couples';
import { sampleFamily } from '#tests/support/sample-family';

const branches = ['lago', 'bosque'];

function gapsAbove({ buds, placedPeople, unions }: CanopyLayout): ReadonlyArray<Gap> {
  const placedById = new Map(placedPeople.map((placed) => [placed.id, placed]));
  const framed = framedIds(unions, placedById);
  const isLines = viewState.view === ViewId.LINES;
  return buds.flatMap(({ isMini, ownerId, y: center }) => {
    const owner = placedById.get(ownerId);
    if (owner == null || center > owner.y) {
      return [];
    }
    const isFramed = framed.has(ownerId);
    const top = isLines ? avatarTop(owner) : owner.y;
    const edge = top - (isFramed ? FRAME_REACH_IN_PIXELS : 0);
    return [{ isFramed, pixels: edge - center - budHeight(isMini) / 2 }];
  });
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 600);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.branches = branches;
  chosenBuds().clear();
});

test.each([ViewId.CANOPY, ViewId.LINES])(
  'keeps the buttons of the %s at one distance from every card',
  (view) => {
    viewState.view = view;
    const gaps = ['child', 'father', 'aunt'].flatMap((id) =>
      gapsAbove(canopyLayout(id, Reach.COMPLETE, branches)),
    );
    expect(gaps.length).toBeGreaterThan(1);
    expect(new Set(gaps.map(({ pixels }) => pixels.toFixed(2)))).toStrictEqual(new Set(['7.00']));
  },
);

test('counts the distance of a couple from its frame', () => {
  viewState.view = ViewId.CANOPY;
  const gaps = ['child', 'father', 'aunt'].flatMap((id) =>
    gapsAbove(canopyLayout(id, Reach.COMPLETE, branches)),
  );
  expect(new Set(gaps.map(({ isFramed }) => isFramed))).toStrictEqual(new Set([false, true]));
});

type Gap = { isFramed: boolean; pixels: number };

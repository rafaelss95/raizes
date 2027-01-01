import { beforeEach, expect, test, vi } from 'vitest';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { avatarTop, budHeight } from '#source/client/tree/canopy-measures';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { sampleFamily } from '#tests/support/sample-family';

const branches = ['lago', 'bosque'];

function gapsAbove({ buds, placedPeople }: CanopyLayout): ReadonlyArray<number> {
  const placedById = new Map(placedPeople.map((placed) => [placed.id, placed]));
  const isLines = viewState.view === ViewId.LINES;
  return buds.flatMap(({ isMini, ownerId, y: center }) => {
    const owner = placedById.get(ownerId);
    if (owner == null || center > owner.y) {
      return [];
    }
    const top = isLines ? avatarTop(owner) : owner.y;
    return [top - center - budHeight(isMini) / 2];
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
    expect(new Set(gaps.map((gap) => gap.toFixed(2)))).toStrictEqual(new Set(['7.00']));
  },
);

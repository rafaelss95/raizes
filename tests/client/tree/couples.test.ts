import { beforeEach, expect, test, vi } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import type { CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { itemGaps } from '#source/client/tree/canopy-measures';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { coupleFramesHtml, unionMarks, unionMarksHtml } from '#source/client/tree/couples';
import { familyWith } from '#tests/support/linked-family';
import { spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';

const branches = ['lago', 'bosque'];
const FRAME_PATTERN = /class="couple-frame"/gu;

function markOf(layout: CanopyLayout, key: string): Point {
  const mark = unionMarks(layout).find((other) => other.key === key);
  if (mark == null) {
    throw new TypeError('The couple has no rings.');
  }
  return mark;
}

function placedIn({ placedPeople }: CanopyLayout, id: string): PlacedPerson {
  const placed = placedPeople.find((person) => person.id === id);
  if (placed == null) {
    throw new TypeError('The person is not on the tree.');
  }
  return placed;
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.branches = branches;
  viewState.view = ViewId.CANOPY;
  chosenBuds().clear();
});

test('keeps a couple closer than siblings', () => {
  expect(itemGaps.couple).toBeLessThan(itemGaps.card / 2);
  expect(itemGaps.miniCouple).toBeLessThan(itemGaps.miniCard);
});

test('puts the rings between the two of a couple, and one frame around them', () => {
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  const middle = (placedIn(layout, 'aunt').x + placedIn(layout, 'companion').x) / 2;
  expect(markOf(layout, 'aunt+companion').x).toBe(middle);
  expect(coupleFramesHtml(layout).match(FRAME_PATTERN)).toHaveLength(1);
  expect(unionMarksHtml(layout)).toContain('data-union="aunt+companion"');
});

test('holds someone with two partners in a single frame, with a pair of rings for each', () => {
  setFamily(
    familyWith({
      aunt: { relationships: [spouseOf('companion'), spouseOf('stepmother')] },
      father: { relationships: [] },
      half: { father: '', mother: '' },
      stepmother: { relationships: [] },
    }),
  );
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  expect(unionMarks(layout).map(({ key }) => key)).toStrictEqual([
    'aunt+companion',
    'aunt+stepmother',
  ]);
  expect(coupleFramesHtml(layout).match(FRAME_PATTERN)).toHaveLength(1);
});

test('marks the parents of the same person even without a relationship in the file', () => {
  setFamily(familyWith({ grandfather: { relationships: [] }, grandmother: { relationships: [] } }));
  const layout = canopyLayout('father', Reach.DIRECT, branches);
  expect(unionMarks(layout).map(({ key }) => key)).toContain('grandfather+grandmother');
});

test('puts the rings above the child when the parents stand apart', () => {
  setFamily(
    familyWith({
      aunt: { siblings: [] },
      mother: { father: 'companion', mother: 'aunt', siblings: [] },
    }),
  );
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  const child = placedIn(layout, 'child');
  const father = placedIn(layout, 'father');
  const mother = placedIn(layout, 'mother');
  expect(mother.x - father.x).toBeGreaterThan(father.width + itemGaps.card);
  const mark = markOf(layout, 'father+mother');
  expect(mark.x).toBe(child.x);
  expect(mark.y).toBeLessThan(child.y);
});

test('brings the children of a couple down from the rings', () => {
  setFamily(familyWith({ half: { father: 'companion', mother: 'aunt' } }));
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  const limb = layout.limbs.find(({ childId }) => childId === 'half');
  expect(limb?.points.at(0)?.x).toBe(markOf(layout, 'aunt+companion').x);
});

test('puts the rings at the height of the faces in the lines, without a frame', () => {
  viewState.view = ViewId.LINES;
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  const { height, y: top } = placedIn(layout, 'aunt');
  expect(markOf(layout, 'aunt+companion').y).toBeLessThan(top + height / 2);
});

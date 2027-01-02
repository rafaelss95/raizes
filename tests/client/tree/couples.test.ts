import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { nameWithSurname } from '#source/client/family/names';
import { UnionKind } from '#source/client/family/union-kind';
import { treeCopy } from '#source/client/texts/tree-texts';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { itemGaps } from '#source/client/tree/canopy-measures';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { unionLinesHtml, unionMarks, unionMarksHtml } from '#source/client/tree/couples';
import { familyWith } from '#tests/support/linked-family';
import { formerSpouseOf, spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';

const DRAWING_PATTERN = /<svg.*?<\/svg>/gu;
const branches = ['lago', 'bosque'];

function markOf(layout: CanopyLayout, key: string): Point {
  const mark = unionMarks(layout).find(({ firstId, secondId }) => `${firstId}+${secondId}` === key);
  if (mark == null) {
    throw new TypeError('The couple has no rings.');
  }
  return mark;
}

function kindOf(layout: CanopyLayout, key: string): UnionKind | undefined {
  return unionMarks(layout).find(({ firstId, secondId }) => `${firstId}+${secondId}` === key)?.kind;
}

function familyOfMarriedFather(): Family {
  return familyWith({
    father: { relationships: [spouseOf('mother')] },
    mother: { relationships: [] },
    stepmother: { relationships: [] },
  });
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
  expect(itemGaps.couple).toBeLessThan(itemGaps.card);
  expect(itemGaps.miniCouple).toBeLessThan(itemGaps.miniCard);
});

test('puts the rings between the two of a couple', () => {
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  const middle = (placedIn(layout, 'aunt').x + placedIn(layout, 'companion').x) / 2;
  expect(markOf(layout, 'aunt+companion').x).toBe(middle);
  expect(unionMarksHtml(layout)).toContain('data-union="aunt+companion+0"');
});

test('gives someone with two partners a pair of rings for each', () => {
  setFamily(
    familyWith({
      aunt: { relationships: [spouseOf('companion'), spouseOf('stepmother')] },
      father: { relationships: [] },
      half: { father: '', mother: '' },
      stepmother: { relationships: [] },
    }),
  );
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  expect(unionMarks(layout).map(({ firstId, secondId }) => `${firstId}+${secondId}`)).toStrictEqual(
    ['aunt+companion', 'aunt+stepmother'],
  );
});

test('puts the parents of someone side by side even without a relationship in the file', () => {
  setFamily(
    familyWith({
      father: { relationships: [formerSpouseOf('mother')] },
      stepmother: { relationships: [] },
    }),
  );
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  expect(placedIn(layout, 'stepmother').y).toBe(placedIn(layout, 'father').y);
  expect(kindOf(layout, 'father+stepmother')).toBe(UnionKind.UNMARRIED);
});

test('gives no sign to two parents when one of them is married to another', () => {
  setFamily(familyOfMarriedFather());
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  const father = placedIn(layout, 'father');
  const other = placedIn(layout, 'stepmother');
  expect(other.y).toBe(father.y);
  expect(Math.abs(other.x - father.x)).toBeGreaterThanOrEqual(father.width + itemGaps.card);
  expect(kindOf(layout, 'father+mother')).toBe(UnionKind.MARRIED);
  expect(kindOf(layout, 'father+stepmother')).toBeUndefined();
});

test('leaves room between someone at the base and the parent of a child outside the marriage', () => {
  setFamily(familyOfMarriedFather());
  const layout = canopyLayout('father', Reach.COMPLETE, branches);
  const father = placedIn(layout, 'father');
  const distances = ['mother', 'stepmother'].map((id) =>
    Math.abs(placedIn(layout, id).x - father.x),
  );
  expect(distances.toSorted((one, other) => one - other)).toStrictEqual(distances);
  expect(new Set(distances).size).toBe(distances.length);
});

test('tells the married, the separated, and those without a marriage in the file', () => {
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  expect(kindOf(layout, 'grandfather+grandmother')).toBe(UnionKind.MARRIED);
  expect(kindOf(layout, 'father+mother')).toBe(UnionKind.SEPARATED);
  expect(kindOf(layout, 'aunt+companion')).toBe(UnionKind.UNMARRIED);
  const html = unionMarksHtml(layout);
  expect(html).toContain(
    treeCopy.unionLabels[UnionKind.SEPARATED](nameWithSurname('father'), nameWithSurname('mother')),
  );
});

test('keeps the sign at the same height when the parents stand apart', () => {
  setFamily(
    familyWith({
      aunt: { siblings: [] },
      mother: { father: 'companion', mother: 'aunt', siblings: [] },
    }),
  );
  const layout = canopyLayout('child', Reach.DIRECT, branches);
  const father = placedIn(layout, 'father');
  const mother = placedIn(layout, 'mother');
  expect(mother.x - father.x).toBeGreaterThan(father.width + itemGaps.card);
  const mark = markOf(layout, 'father+mother');
  expect(mark.x).toBe((father.x + mother.x) / 2);
  expect(mark.y).toBeLessThan(father.y + father.height / 2);
  const close = canopyLayout('aunt', Reach.DIRECT, branches);
  const rings = markOf(close, 'aunt+companion');
  expect(rings.y - placedIn(close, 'aunt').y).toBe(mark.y - father.y);
  expect(unionLinesHtml(layout)).toContain('<path');
});

test('puts a sign below each parent when someone stands between them', () => {
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  const father = placedIn(layout, 'father');
  const between = { ...placedIn(layout, 'mother'), id: 'aunt' };
  const mother = { ...placedIn(layout, 'aunt'), id: 'mother' };
  const marks = unionMarks({ ...layout, placedPeople: [father, between, mother] });
  expect(marks.map((mark) => mark.x)).toStrictEqual([father.x, mother.x]);
});

test('brings the children of a couple down from the rings', () => {
  setFamily(familyWith({ half: { father: 'companion', mother: 'aunt' } }));
  const layout = canopyLayout('child', Reach.COMPLETE, branches);
  const limb = layout.limbs.find(({ childId }) => childId === 'half');
  expect(limb?.points.at(0)?.x).toBe(markOf(layout, 'aunt+companion').x);
});

test('puts the rings at the height of the faces in the lines', () => {
  viewState.view = ViewId.LINES;
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  const { height, y: top } = placedIn(layout, 'aunt');
  expect(markOf(layout, 'aunt+companion').y).toBeLessThan(top + height / 2);
});

test('leaves a gap with a line between the cards of every couple of the canopy', () => {
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  const aunt = placedIn(layout, 'aunt');
  const companion = placedIn(layout, 'companion');
  expect(Math.abs(companion.x - aunt.x) - aunt.width).toBe(itemGaps.couple);
  expect(unionLinesHtml(layout)).toContain(`data-link="aunt${VALUE_SEPARATOR}companion"`);
});

test('gives the separated the rings of the married, with a word and room for it', () => {
  setFamily(familyWith({ aunt: { relationships: [formerSpouseOf('companion')] }, companion: {} }));
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  const aunt = placedIn(layout, 'aunt');
  const distance = Math.abs(placedIn(layout, 'companion').x - aunt.x) - aunt.width;
  expect(distance).toBe(itemGaps.separatedCouple);
  const separated = unionMarksHtml(layout);
  expect(separated).toContain(`>${treeCopy.separatedSign}</span>`);
  setFamily(familyWith({ aunt: { relationships: [spouseOf('companion')] }, companion: {} }));
  const married = unionMarksHtml(canopyLayout('aunt', Reach.DIRECT, branches));
  expect(married).not.toContain(treeCopy.separatedSign);
  expect(separated.match(DRAWING_PATTERN)).toStrictEqual(married.match(DRAWING_PATTERN));
});

test('tells the level of the marriage in the line and in the rings', () => {
  const marriageProof = Proof.INDEXED;
  setFamily(
    familyWith({
      aunt: { marriageProof, relationships: [spouseOf('companion')] },
      companion: { marriageProof },
    }),
  );
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  for (const html of [unionLinesHtml(layout), unionMarksHtml(layout)]) {
    expect(html).toContain(`data-level="${LinkLevel.VERY_PROBABLE}"`);
  }
});

test('tells no level for a couple without a marriage in the file', () => {
  const layout = canopyLayout('aunt', Reach.DIRECT, branches);
  expect([unionLinesHtml(layout), unionMarksHtml(layout)].join('')).not.toContain('data-level');
});

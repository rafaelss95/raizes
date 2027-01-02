import { beforeEach, expect, test, vi } from 'vitest';
import type { PrintShape, PrintSheet } from '#source/client/scenes/print-tree/print-types';
import type { DrawnBox } from '#tests/client/scenes/fakes/drawn-boxes';
import { viewState } from '#source/client/app/view-state';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { setFamily } from '#source/client/family/family-store';
import { familySheet } from '#source/client/scenes/print-tree/family-sheet';
import { isLegible, sheetCount } from '#source/client/scenes/print-tree/print-paper';
import { PaperSize } from '#source/client/scenes/print-tree/print-types';
import { shapePath } from '#source/client/scenes/print-tree/shape-path';
import { boxOf, pointsOf, touchedBy } from '#tests/client/scenes/fakes/drawn-boxes';
import { FakePage } from '#tests/client/scenes/fakes/fake-brand-page';
import { crowdedFamily } from '#tests/support/crowded-family';

const BAND_INK = '#efe5ca';
const LETTER_ROOM = 0.4;
const NAME_INK = '#241a10';
const ROW_INK = '#7a5c33';
const TITLE_INK = '#4a3320';
const letterInks = new Set([NAME_INK, ROW_INK, TITLE_INK]);
const fewPeople = crowdedFamily(5);
const manyPeople = crowdedFamily(20);

function drawn(family = manyPeople): PrintSheet {
  setFamily(family);
  viewState.rootId = family.startPersonId;
  return familySheet(family.startPersonId);
}

function lettersOf({ shapes }: PrintSheet): ReadonlyArray<DrawnBox> {
  return shapes.flatMap((shape) => {
    const { fill, letters = [] } = shape;
    return letters.length > 0 && letterInks.has(fill ?? '') ? [boxOf(shape)] : [];
  });
}

function stemBoxes({ shapes }: PrintSheet): ReadonlyArray<DrawnBox> {
  const stems = shapes.filter(
    ({ path = '', stroke, width = 1 }) => stroke != null && isStem(path, width),
  );
  return stems.flatMap((stem) => {
    const points = pointsOf({ ...stem, path: firstLine(shapePath(stem)) });
    return points.slice(1).map((point, index) => {
      const before = points[index] ?? point;
      return {
        bottom: Math.max(point.y, before.y),
        left: Math.min(point.x, before.x),
        right: Math.max(point.x, before.x) + LETTER_ROOM,
        top: Math.min(point.y, before.y) - LETTER_ROOM,
      };
    });
  });
}

function firstLine(path: string): string {
  const [, line = ''] = path.split('M');
  return `M${line}`;
}

function isStem(path: string, width: number): boolean {
  return width > 0.45 && !/[a-z]/u.test(path);
}

function outside({ grid, height, shapes, width }: PrintSheet): ReadonlyArray<PrintShape> {
  expect(grid.across * grid.down).toBeGreaterThan(0);
  return shapes.filter((shape) => {
    if (shape.fill === BAND_INK || shapePath(shape).length === 0) {
      return false;
    }
    const { bottom, left, right, top } = boxOf(shape);
    return left < 0 || top < 0 || right > width || bottom > height;
  });
}

beforeEach(() => {
  vi.stubGlobal('document', new FakePage());
  viewState.confirmations = [];
});

test('has as many people as the largest families', () =>
  expect(manyPeople.people.length).toBeGreaterThan(1200));

test.each([
  { family: fewPeople, name: 'few' },
  { family: manyPeople, name: 'many' },
])('keeps the names of $name people inside the paper and apart', ({ family }) => {
  const sheet = drawn(family);
  const letters = lettersOf(sheet);
  const stems = stemBoxes(sheet);
  expect(sheet.personCount).toBe(family.people.length);
  expect(outside(sheet)).toStrictEqual([]);
  expect(touchedBy(letters, letters, LETTER_ROOM)).toStrictEqual([]);
  expect(touchedBy(letters, stems, LETTER_ROOM / 2)).toStrictEqual([]);
  expect(stems.length).toBeGreaterThan(family.people.length / 4);
  expect(isLegible(sheet, PaperSize.A1)).toBe(true);
  expect(sheetCount(sheet) > 1).toBe(family === manyPeople);
});

test('draws only who the filters keep', () => {
  const family = crowdedFamily(8);
  const everyone = drawn(family);
  viewState.confirmations = openingConfirmations;
  const confirmed = drawn(family);
  expect(confirmed.personCount).toBeGreaterThan(1);
  expect(confirmed.personCount).toBeLessThan(everyone.personCount);
});

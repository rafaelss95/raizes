import { beforeEach, expect, test, vi } from 'vitest';
import { dropLeaves } from '#source/client/motion/falling-leaves';
import { viewportElement } from '#source/client/page/areas';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlMatching, controlsMatching } from '#tests/client/controls/fakes/controls-page';

const LEAF_COUNT = 5;
const SHOWER_IN_MILLISECONDS = 6000;

beforeEach(() => {
  openWholePage();
});

test('drops the leaves and cleans them afterwards', () => {
  dropLeaves(viewportElement(), LEAF_COUNT);
  expect(controlsMatching('.leaf-shower svg')).toHaveLength(LEAF_COUNT);
  expect(controlMatching('.leaf-shower span').animate).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(SHOWER_IN_MILLISECONDS);
  expect(controlsMatching('.leaf-shower')).toHaveLength(0);
});

test('drops no leaf for who prefers less motion', () => {
  openWholePage({ isMotionReduced: true });
  dropLeaves(viewportElement(), LEAF_COUNT);
  expect(controlsMatching('.leaf-shower')).toHaveLength(0);
});

test('keeps the same leaves falling behind the tree', () => {
  const leaves = controlsMatching('[data-element="falling-leaves"] span').map(
    ({ attributes }) => attributes,
  );
  openWholePage();
  expect(leaves.length).toBeGreaterThan(0);
  expect(
    controlsMatching('[data-element="falling-leaves"] span').map(({ attributes }) => attributes),
  ).toStrictEqual(leaves);
});

import { expect, test } from 'vitest';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlsLike } from '#tests/client/controls/fakes/controls-page';

test('keeps the same leaves falling behind the tree', () => {
  openWholePage();
  const leaves = controlsLike({ inside: 'falling-leaves', tag: 'span' }).map(
    ({ attributes }) => attributes,
  );
  openWholePage();
  expect(leaves.length).toBeGreaterThan(0);
  expect(
    controlsLike({ inside: 'falling-leaves', tag: 'span' }).map(({ attributes }) => attributes),
  ).toStrictEqual(leaves);
});

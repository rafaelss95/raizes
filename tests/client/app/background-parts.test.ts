import { beforeEach, expect, test } from 'vitest';
import { backgroundParts } from '#source/client/app/background-parts';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';

beforeEach(() => showControlsPage());

test('leaves the heavy 3D tree for who opens it', () => {
  const actions = backgroundParts().flatMap((part) => part.actions);
  expect(actions).toContain('renderMap');
  expect(actions).not.toContain('openTree3D');
});

test('brings the falling leaves before everything else', async () => {
  const [first] = backgroundParts();
  await expect(first?.load()).resolves.toHaveProperty('name', 'startFallingLeaves');
});

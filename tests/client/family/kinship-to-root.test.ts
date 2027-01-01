import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { kinshipToRoot } from '#source/client/family/kinship-to-root';
import { sceneFamily } from '#tests/support/scene-family';

beforeEach(() => {
  setFamily(sceneFamily);
  viewState.rootId = 'child';
});

test.each([
  ['grandfather', 'Seu avô'],
  ['grandmother', 'Sua avó'],
  ['child', ''],
])('speaks to who is seeing the tree about %s', (id, text) => {
  setViewer('child');
  expect(kinshipToRoot(id)).toBe(text);
});

test('names the person of the tree when someone else is seeing it', () => {
  setViewer('father');
  expect(kinshipToRoot('grandfather')).toBe('Avô de Ana Clara');
});

import { expect, test } from 'vitest';
import { PictureState, startThumbnails } from '#source/client/scenes/documents/picture-state';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { pageElement, pageElementLike, showFakePage } from '#tests/client/scenes/fakes/fake-page';

test.each([
  { state: PictureState.READY, type: 'load' },
  { state: PictureState.BROKEN, type: 'error' },
])('marks a thumbnail as $state after $type', ({ state, type }) => {
  showFakePage();
  startThumbnails();
  const panel = pageElement('person-panel');
  panel.innerHTML = '<span class="document-thumbnail" data-picture="loading">';
  const thumbnail = pageElementLike({ data: { picture: anyValue }, inside: 'person-panel' });
  thumbnail.fire(type);
  expect(thumbnail.dataset.picture).toBe(state);
});

test('leaves other pictures alone', () => {
  showFakePage();
  startThumbnails();
  const panel = pageElement('person-panel');
  panel.fire('load');
  expect(panel.dataset.picture).toBeUndefined();
});

import { expect, test } from 'vitest';
import {
  PictureState,
  setPictureState,
  startThumbnails,
  waitForPicture,
} from '#source/client/scenes/documents/picture-state';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import {
  pageElement,
  pageElementLike,
  passTime,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';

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

test('shows the loading only for a picture that takes long', async () => {
  showFakePage();
  const slow = document.createElement('div');
  const quick = document.createElement('div');
  waitForPicture(slow);
  waitForPicture(quick);
  setPictureState(quick, PictureState.READY);
  expect(slow.dataset.picture).toBe(PictureState.WAITING);
  await passTime(500);
  expect(slow.dataset.picture).toBe(PictureState.LOADING);
  expect(quick.dataset.picture).toBe(PictureState.READY);
});

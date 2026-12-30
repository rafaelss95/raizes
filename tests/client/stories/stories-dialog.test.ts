import { expect, test } from 'vitest';
import type { WholePage, WholePageLook } from '#tests/client/app/fakes/whole-page';
import { viewState } from '#source/client/app/view-state';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';
import { closingPresses } from '#tests/client/controls/fakes/dialog-presses';
import { storyFamily } from '#tests/support/story-family';

function openStories(look: WholePageLook = {}): WholePage {
  const page = openWholePage({ family: storyFamily, ...look });
  controlMatching('[data-element="menu"] [data-opens="stories"]').fire('click');
  return page;
}

function pressedTabs(): ReadonlyArray<string | undefined> {
  return controlsMatching('[data-element="stories-tabs"] button').flatMap((button) =>
    button.getAttribute('aria-pressed') === 'true' ? [button.dataset.story] : [],
  );
}

test('opens on the first branch and changes to another one', () => {
  const { history } = openStories();
  expect(pressedTabs()).toStrictEqual(['lago']);
  expect(controlOf('stories-body').textContent).toContain('Abel Lago');
  controlMatching('[data-element="stories-tabs"] [data-story="vale"]').fire('click');
  expect(pressedTabs()).toStrictEqual(['vale']);
  expect(controlOf('stories-body').textContent).not.toContain('Abel Lago');
  expect(history.address.search).toContain('stories=vale');
});

test('opens a person from the text', () => {
  openStories();
  controlOf('stories-body').click();
  expect(controlOf('stories-modal').hidden).toBe(false);
  controlMatching('[data-element="stories-body"] [data-go-to-person="traveler"]').fire('click');
  expect(controlOf('stories-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe('traveler');
});

test('closes like the other windows', () => {
  openStories();
  expect(closingPresses('stories-modal')).toStrictEqual([true, true, true]);
});

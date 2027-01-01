import { expect, test } from 'vitest';
import { elementOf } from '#source/client/page/dom';
import { coverSiblings } from '#source/client/windows/covered-siblings';
import { controlOf, showControlsPage } from '#tests/client/controls/fakes/controls-page';

test('turns off what is behind and leaves the cover on', () => {
  showControlsPage({
    markup: '<div><p data-element="behind"></p><p data-element="cover"></p></div>',
  });
  coverSiblings(elementOf('cover', HTMLElement), true);
  expect(controlOf('behind').hasAttribute('inert')).toBe(true);
  expect(controlOf('cover').hasAttribute('inert')).toBe(false);
  coverSiblings(elementOf('cover', HTMLElement), false);
  expect(controlOf('behind').hasAttribute('inert')).toBe(false);
});

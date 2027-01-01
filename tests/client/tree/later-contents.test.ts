import { beforeEach, expect, test, vi } from 'vitest';
import { renderCanopy } from '#source/client/tree/canopy';
import { forgetContents, laterContents } from '#source/client/tree/later-contents';
import { showView } from '#source/client/tree/viewport';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { wideFamily } from '#tests/support/wide-family';

const FAR_ANCESTOR = 'line-64';
const FAR_IN_PIXELS = 99_999;
const SMALLEST_SCALE = 0.04;

function avatarCount(id: string): number {
  return controlsLike({ inside: { data: { id } }, part: 'avatar' }).length;
}

beforeEach(() => {
  openWholePage({ family: wideFamily, search: '?reach=complete' });
  showView({ scale: 1, ...placeAt(FAR_IN_PIXELS, FAR_IN_PIXELS) }, false);
  renderCanopy(false);
});

test('writes inside a card only when it comes near the screen, and only once', () => {
  expect(avatarCount(FAR_ANCESTOR)).toBe(0);
  expect(controlLike({ data: { id: FAR_ANCESTOR } }).getAttribute('aria-label')).not.toBe('');
  showView({ scale: SMALLEST_SCALE, ...placeAt(0, 0) }, false);
  expect(avatarCount(FAR_ANCESTOR)).toBe(1);
  showView({ scale: 1, ...placeAt(FAR_IN_PIXELS, FAR_IN_PIXELS) }, false);
  showView({ scale: SMALLEST_SCALE, ...placeAt(0, 0) }, false);
  expect(avatarCount(FAR_ANCESTOR)).toBe(1);
});

test('writes nothing of a drawing that is gone', () => {
  const contentsHtml = vi.fn<() => string>();
  expect(laterContents(`card:${FAR_ANCESTOR}`, contentsHtml)).toBe(
    `data-contents="card:${FAR_ANCESTOR}"`,
  );
  forgetContents();
  showView({ scale: SMALLEST_SCALE, ...placeAt(0, 0) }, false);
  expect(contentsHtml).not.toHaveBeenCalled();
});

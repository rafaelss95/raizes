import { beforeEach, expect, test, vi } from 'vitest';
import { elementOf } from '#source/client/page/dom';
import {
  closestElement,
  fadeOut,
  focusedElement,
  returnFocus,
} from '#source/client/scenes/camera/dialog-motion';
import { MissingElementError } from '#source/errors/missing-element-error';
import { FakeAnimation } from '#tests/client/scenes/fakes/fake-animation';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { pageElement, passTime, showFakePage } from '#tests/client/scenes/fakes/fake-page';

beforeEach(() => {
  showFakePage();
});

test('ends a fade once and forgets an interrupted one', async () => {
  const viewer = elementOf('journey', HTMLElement);
  const onEnd = vi.fn<() => void>();
  fadeOut(viewer, 100, onEnd);
  await passTime(1);
  expect(onEnd).toHaveBeenCalledOnce();
  const finished = Promise.reject(new MissingElementError('journey'));
  const interrupted = Object.assign(new FakeAnimation({}), { finished });
  pageElement('journey').animate.mockReturnValueOnce(interrupted);
  fadeOut(viewer, 100, onEnd);
  await passTime(1);
  expect(onEnd).toHaveBeenCalledOnce();
});

test('returns the focus only to an element still on the page', () => {
  FakeElement.focused = null;
  expect(focusedElement()).toBeNull();
  returnFocus(null);
  pageElement('journey-skip').focus();
  const before = focusedElement();
  pageElement('journey').focus();
  returnFocus(before);
  expect(FakeElement.focused).toBe(pageElement('journey-skip'));
  pageElement('journey').focus();
  pageElement('journey-skip').isConnected = false;
  returnFocus(before);
  expect(FakeElement.focused).toBe(pageElement('journey'));
});

test('finds nothing around an event without an element', () => {
  expect(closestElement(new Event('click'), '[data-place]')).toBeNull();
});

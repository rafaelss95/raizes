import { beforeEach, expect, test } from 'vitest';
import type { ControlElement } from '#tests/client/controls/fakes/control-element';
import { messageState } from '#source/client/controls/message-state';
import { tooltipState } from '#source/client/controls/tooltip-state';
import { fullScreenCopy, menuCopy } from '#source/client/texts/controls-texts';
import { controlOf, fireOnWindow } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

beforeEach(() => {
  startSampleControls();
});

function shownText(): string | null {
  const { isShown, text } = tooltipState.current();
  return isShown ? text : null;
}

function overIcon(): ControlElement {
  const button = controlOf('reading-full-screen');
  button.fire('pointerover', { pointerType: 'mouse' });
  return button;
}

test('names an icon while the pointer is over it', () => {
  const button = overIcon();
  button.fire('pointerover', { pointerType: 'mouse' });
  expect(shownText()).toBe(fullScreenCopy.enter);
  button.fire('pointerout', { relatedTarget: button });
  expect(shownText()).toBe(fullScreenCopy.enter);
  button.fire('pointerout', { relatedTarget: null });
  expect(shownText()).toBeNull();
});

test('shows nothing over an element without a name', () => {
  controlOf('world').fire('pointerover', { pointerType: 'mouse' });
  controlOf('world').fire('pointerout', { relatedTarget: null });
  controlOf('world').fire('focusin');
  expect(shownText()).toBeNull();
});

test('names an icon reached with the keyboard', () => {
  const button = controlOf('reading-full-screen');
  button.fire('focusin');
  expect(shownText()).toBeNull();
  button.states.add('focus-visible');
  button.fire('focusin');
  expect(shownText()).toBe(fullScreenCopy.enter);
  button.fire('focusout');
  expect(shownText()).toBeNull();
});

test('hides the name with a touch or a scroll', () => {
  overIcon().fire('pointerdown', { pointerType: 'mouse' });
  expect(shownText()).toBe(fullScreenCopy.enter);
  controlOf('world').fire('pointerdown', { pointerType: 'touch' });
  expect(shownText()).toBeNull();
  overIcon();
  fireOnWindow('scroll');
  expect(shownText()).toBeNull();
});

test('names nothing for a finger, not even with the focus that it leaves', () => {
  const button = controlOf('reading-full-screen');
  button.states.add('focus-visible');
  button.fire('pointerover', { pointerType: 'touch' });
  button.fire('pointerdown', { pointerType: 'touch' });
  button.fire('focusin');
  expect(shownText()).toBeNull();
  button.fire('keydown', { key: 'Tab' });
  button.fire('focusin');
  expect(shownText()).toBe(fullScreenCopy.enter);
});

test('explains a locked field in a message to who touches it', () => {
  const field = controlOf('world');
  field.classList.add('stored');
  Object.assign(field.dataset, { label: 'Kept' });
  field.fire('pointerdown', { pointerType: 'touch' });
  field.click();
  expect(shownText()).toBeNull();
  expect(messageState.current().toast.text).toBe('Kept');
});

test('explains a locked field with a click', () => {
  const field = controlOf('world');
  field.classList.add('stored');
  field.setAttribute('aria-label', menuCopy.open);
  field.click();
  expect(shownText()).toBe(menuCopy.open);
});

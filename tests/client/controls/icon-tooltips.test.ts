import { beforeEach, expect, test } from 'vitest';
import type { ControlElement } from '#tests/client/controls/fakes/control-element';
import { showToast } from '#source/client/controls/messages';
import { menuCopy } from '#source/client/texts/controls-texts';
import {
  controlOf,
  controlsMatching,
  fireOnWindow,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

beforeEach(() => {
  startSampleControls();
});

function iconTooltipFacts(): ReadonlyArray<IconFacts> {
  return controlsMatching('.icon-tooltip').map(({ hidden, textContent }) => ({
    isHidden: hidden,
    text: textContent,
  }));
}

function overIcon(): ControlElement {
  const button = controlOf('full-screen-button');
  button.fire('pointerover', { pointerType: 'mouse' });
  return button;
}

test('names an icon while the pointer is over it', () => {
  const button = overIcon();
  button.fire('pointerover', { pointerType: 'mouse' });
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: false, text: 'Expand' }]);
  button.fire('pointerout', { relatedTarget: button });
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: false, text: 'Expand' }]);
  button.fire('pointerout', { relatedTarget: null });
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: 'Expand' }]);
});

test('shows nothing over an element without a name', () => {
  controlOf('world').fire('pointerover', { pointerType: 'mouse' });
  controlOf('world').fire('pointerout', { relatedTarget: null });
  controlOf('world').fire('focusin');
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: '' }]);
});

test('names an icon reached with the keyboard', () => {
  const button = controlOf('full-screen-button');
  button.fire('focusin');
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: '' }]);
  button.states.add('focus-visible');
  button.fire('focusin');
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: false, text: 'Expand' }]);
  button.fire('focusout');
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: 'Expand' }]);
});

test('hides the name with a touch or a scroll', () => {
  overIcon().fire('pointerdown', { pointerType: 'mouse' });
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: false, text: 'Expand' }]);
  controlOf('world').fire('pointerdown', { pointerType: 'touch' });
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: 'Expand' }]);
  overIcon();
  fireOnWindow('scroll');
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: 'Expand' }]);
});

test('names nothing for a finger, not even with the focus that it leaves', () => {
  const button = controlOf('full-screen-button');
  button.states.add('focus-visible');
  button.fire('pointerover', { pointerType: 'touch' });
  button.fire('pointerdown', { pointerType: 'touch' });
  button.fire('focusin');
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: '' }]);
  button.fire('keydown', { key: 'Tab' });
  button.fire('focusin');
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: false, text: 'Expand' }]);
});

test('explains a locked field in a message to who touches it', () => {
  const field = controlOf('world');
  field.classList.add('stored');
  Object.assign(field.dataset, { label: 'Kept' });
  field.fire('pointerdown', { pointerType: 'touch' });
  field.click();
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: true, text: '' }]);
  expect(controlOf('toast').textContent).toBe('Kept');
});

test('explains a locked field with a click', () => {
  const field = controlOf('toast');
  showToast('Sent');
  field.classList.add('stored');
  field.setAttribute('aria-label', menuCopy.open);
  field.click();
  expect(iconTooltipFacts()).toStrictEqual([{ isHidden: false, text: menuCopy.open }]);
});

type IconFacts = { isHidden: boolean; text: string };

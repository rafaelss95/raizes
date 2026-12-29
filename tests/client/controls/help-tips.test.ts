import { beforeEach, expect, test } from 'vitest';
import { hideHelpTip } from '#source/client/controls/help-tips';
import { controlOf, fireOnWindow, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const HIDING_IN_MILLISECONDS = 150;

beforeEach(() => {
  startSampleControls();
  hideHelpTip();
});

test('pins a tip with a click and hides it with another', () => {
  const button = controlOf('help-reach');
  const tip = controlOf('tip-reach');
  button.click();
  button.fire('blur');
  expect(tip.hidden).toBe(false);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  button.click();
  expect(tip.hidden).toBe(true);
  expect(button.getAttribute('aria-expanded')).toBe('false');
});

test('shows a tip only while the pointer is over it', async () => {
  const button = controlOf('help-reach');
  const tip = controlOf('tip-reach');
  button.fire('mouseenter');
  expect(tip.hidden).toBe(false);
  tip.states.add('hover');
  button.fire('mouseleave');
  await passTime(HIDING_IN_MILLISECONDS);
  expect(tip.hidden).toBe(false);
  tip.fire('mouseleave');
  expect(tip.hidden).toBe(true);
  tip.states.delete('hover');
  button.fire('mouseenter');
  button.fire('mouseleave');
  await passTime(HIDING_IN_MILLISECONDS);
  expect(tip.hidden).toBe(true);
});

test('keeps a pinned tip when the pointer passes over another button', () => {
  controlOf('help-reach').click();
  controlOf('help-branches').fire('mouseenter');
  expect(controlOf('tip-branches').hidden).toBe(true);
  controlOf('help-branches').fire('focus');
  expect(controlOf('tip-branches').hidden).toBe(false);
  expect(controlOf('tip-reach').hidden).toBe(true);
});

test('hides a tip with Escape or a press outside', () => {
  const button = controlOf('help-reach');
  const tip = controlOf('tip-reach');
  button.click();
  tip.fire('pointerdown');
  button.fire('pointerdown');
  expect(tip.hidden).toBe(false);
  controlOf('world').fire('pointerdown');
  expect(tip.hidden).toBe(true);
  button.click();
  pressPageKey('a');
  expect(tip.hidden).toBe(false);
  pressPageKey('Escape');
  expect(tip.hidden).toBe(true);
});

test('places a tall tip again when the screen changes', () => {
  const tip = controlOf('tip-reach');
  controlOf('help-reach').click();
  expect(tip.style.maxHeight).toBe('');
  tip.offsetHeight = 900;
  fireOnWindow('resize');
  expect(tip.style.overflowY).toBe('auto');
  expect(tip.style.position).toBe('fixed');
});

import { beforeEach, expect, test } from 'vitest';
import { hideHelpTooltip } from '#source/client/controls/help-tooltips';
import { controlOf, fireOnWindow, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const HIDING_IN_MILLISECONDS = 150;

beforeEach(() => {
  startSampleControls();
  hideHelpTooltip();
});

test('pins a tooltip with a click and hides it with another', () => {
  const button = controlOf('help-reach');
  const tooltip = controlOf('tooltip-reach');
  button.click();
  button.fire('blur');
  expect(tooltip.hidden).toBe(false);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  button.click();
  expect(tooltip.hidden).toBe(true);
  expect(button.getAttribute('aria-expanded')).toBe('false');
});

test('shows a tooltip only while the pointer is over it', async () => {
  const button = controlOf('help-reach');
  const tooltip = controlOf('tooltip-reach');
  button.fire('mouseenter');
  expect(tooltip.hidden).toBe(false);
  tooltip.states.add('hover');
  button.fire('mouseleave');
  await passTime(HIDING_IN_MILLISECONDS);
  expect(tooltip.hidden).toBe(false);
  tooltip.fire('mouseleave');
  expect(tooltip.hidden).toBe(true);
  tooltip.states.delete('hover');
  button.fire('mouseenter');
  button.fire('mouseleave');
  await passTime(HIDING_IN_MILLISECONDS);
  expect(tooltip.hidden).toBe(true);
});

test('keeps a pinned tooltip when the pointer passes over another button', () => {
  controlOf('help-reach').click();
  controlOf('help-branches').fire('mouseenter');
  expect(controlOf('tooltip-branches').hidden).toBe(true);
  controlOf('help-branches').fire('focus');
  expect(controlOf('tooltip-branches').hidden).toBe(false);
  expect(controlOf('tooltip-reach').hidden).toBe(true);
});

test('hides a tooltip with Escape or a press outside', () => {
  const button = controlOf('help-reach');
  const tooltip = controlOf('tooltip-reach');
  button.click();
  tooltip.fire('pointerdown');
  button.fire('pointerdown');
  expect(tooltip.hidden).toBe(false);
  controlOf('world').fire('pointerdown');
  expect(tooltip.hidden).toBe(true);
  button.click();
  pressPageKey('a');
  expect(tooltip.hidden).toBe(false);
  pressPageKey('Escape');
  expect(tooltip.hidden).toBe(true);
});

test('places a tall tooltip again when the screen changes', () => {
  const tooltip = controlOf('tooltip-reach');
  controlOf('help-reach').click();
  expect(tooltip.style.maxHeight).toBe('');
  tooltip.offsetHeight = 900;
  fireOnWindow('resize');
  expect(tooltip.style.overflowY).toBe('auto');
  expect(tooltip.style.position).toBe('fixed');
});

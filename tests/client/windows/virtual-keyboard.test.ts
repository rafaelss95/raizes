import { expect, test } from 'vitest';
import { controlOf, fireOnScreen } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const FOCUS_COUNT = 2;
const OPENING_TIME = 350;

test('lifts an open form above the keyboard of a phone', async () => {
  startSampleControls({ isPhone: true });
  const windowElement = controlOf('suggestion-modal');
  controlOf('suggestion-button').click();
  controlOf('suggestion-message').focus();
  fireOnScreen('resize', { height: 320.4, offsetTop: 10 });
  expect(windowElement.classList.contains('keyboard-open')).toBe(true);
  expect(windowElement.style).toMatchObject({ '--visual-height': '320px', '--visual-top': '10px' });
  expect(controlOf('suggestion-message').scrollIntoView).toHaveBeenCalledOnce();
  controlOf('suggestion-message').fire('focusin');
  await passTime(OPENING_TIME);
  expect(controlOf('suggestion-message').scrollIntoView).toHaveBeenCalledTimes(FOCUS_COUNT);
  windowElement.hidden = true;
  windowElement.fire('mutation');
  await passTime(OPENING_TIME);
  expect(windowElement.classList.contains('keyboard-open')).toBe(false);
  expect(windowElement.style['--visual-height']).toBeUndefined();
});

test('leaves the form in place without a keyboard', () => {
  startSampleControls({ isPhone: true });
  controlOf('suggestion-button').click();
  fireOnScreen('scroll', { height: 580, offsetTop: 0 });
  expect(controlOf('suggestion-modal').classList.contains('keyboard-open')).toBe(false);
});

test('starts in a browser that does not report the visible area', () => {
  startSampleControls({ hasVisualViewport: false, isPhone: true });
  controlOf('suggestion-button').click();
  fireOnScreen('resize', { height: 320, offsetTop: 0 });
  expect(controlOf('suggestion-modal').classList.contains('keyboard-open')).toBe(false);
});

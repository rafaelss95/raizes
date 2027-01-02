import { expect, test } from 'vitest';
import { enhanceSelect } from '#source/client/controls/select-menu';
import { elementOf } from '#source/client/page/dom';
import { controlLike, controlOf } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const CLOSING_TIME = 200;
const lowButton = { bottom: 580, height: 40, left: 20, right: 320, top: 540, width: 300 };

test('floats over an open form, scrolls only its options, and goes back to its place', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const popup = controlLike({ inside: 'suggestion-person-field', part: 'select-popup' });
  const home = popup.parent;
  Object.assign(popup, { offsetHeight: 900, scrollHeight: 900 });
  controlOf('suggestion-modal').hidden = false;
  controlOf('suggestion-person-button').bounds = lowButton;
  controlOf('suggestion-person-button').click();
  expect(popup.parent?.tag).toBe('body');
  expect(popup.style).toMatchObject({ 'overflow-y': 'hidden', position: 'fixed', width: '420px' });
  expect(controlLike({ inside: popup, role: 'listbox' }).style.maxHeight).toBe('80px');
  popup.fire('pointerdown');
  expect(popup.hidden).toBe(false);
  await passTime(CLOSING_TIME);
  controlOf('suggestion-person-button').click();
  await passTime(CLOSING_TIME);
  expect(popup.parent).toBe(home);
  expect(popup.style.position).toBeUndefined();
});

test('stays in place outside the form', () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const popup = controlLike({ inside: 'reach-field', part: 'select-popup' });
  const home = popup.parent;
  controlOf('reach-select-button').click();
  expect(popup.hidden).toBe(false);
  expect(popup.parent).toBe(home);
});

import { expect, test } from 'vitest';
import { controlLike, controlOf } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const CLOSING_TIME = 200;
const lowButton = { bottom: 580, height: 40, left: 20, right: 320, top: 540, width: 300 };

test('floats over an open drawer and goes back to its place', async () => {
  startSampleControls();
  const list = controlOf('branches-list');
  controlOf('filters-button').click();
  controlOf('branches-button').bounds = lowButton;
  list.offsetHeight = 900;
  controlOf('branches-button').click();
  await passTime(CLOSING_TIME);
  expect(list.parent?.tag).toBe('body');
  expect(list.style).toMatchObject({
    'max-height': '528px',
    'overflow-y': 'auto',
    position: 'fixed',
    width: '300px',
  });
  controlOf('branches-button').click();
  await passTime(CLOSING_TIME);
  expect(list.parent).toBe(controlOf('branches-field'));
  expect(list.style.position).toBeUndefined();
});

test('scrolls only the options of a tall select', () => {
  startSampleControls();
  const popup = controlLike({ inside: 'reach-field', part: 'select-popup' });
  Object.assign(popup, { offsetHeight: 900, scrollHeight: 900 });
  controlOf('filters-button').click();
  controlOf('reach-select-button').bounds = lowButton;
  controlOf('reach-select-button').click();
  expect(popup.parent?.tag).toBe('body');
  expect(popup.style['overflow-y']).toBe('hidden');
  expect(controlLike({ inside: popup, role: 'listbox' }).style.maxHeight).toBe('80px');
  popup.fire('pointerdown');
  expect(popup.hidden).toBe(false);
});

test('stays in place outside the drawer and the form', () => {
  startSampleControls();
  controlOf('branches-button').click();
  expect(controlOf('branches-list').parent).toBe(controlOf('branches-field'));
});

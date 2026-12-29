import { expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { showHint, showNotice, showToast } from '#source/client/controls/messages';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const LEAVE_TIME = 260;
const NOTICE_TIME = 2600;
const TOAST_TIME = 4000;

test('shows a notice for a moment', async () => {
  startSampleControls();
  showNotice('Copied');
  const notice = controlOf('notice');
  expect(controlOf('notice-text').textContent).toBe('Copied');
  expect(controlOf('notice-undo').hidden).toBe(true);
  expect(notice.classList.contains('visible')).toBe(true);
  await passTime(NOTICE_TIME);
  expect(notice.classList.contains('visible')).toBe(false);
});

test('undoes from a notice that stays longer', async () => {
  startSampleControls();
  const undo = vi.fn<() => void>();
  showNotice('Changed', undo);
  await passTime(NOTICE_TIME);
  expect(controlOf('notice').classList.contains('visible')).toBe(true);
  controlOf('notice-undo').click();
  expect(undo).toHaveBeenCalledOnce();
  expect(controlOf('notice').classList.contains('visible')).toBe(false);
});

test('shows a toast that leaves by itself or with a click', async () => {
  startSampleControls();
  const toast = controlOf('toast');
  showToast('Sent');
  expect(toast.textContent).toBe('Sent');
  await passTime(TOAST_TIME);
  expect(toast.classList.contains('visible')).toBe(false);
  await passTime(LEAVE_TIME);
  expect(toast.hidden).toBe(true);
  showToast('Sent again');
  toast.click();
  await passTime(LEAVE_TIME);
  expect(toast.hidden).toBe(true);
});

test('shows the hint until the tree is touched', () => {
  startSampleControls();
  const hint = controlOf('hint');
  controlOf('viewport').fire('pointerdown');
  expect(storedText(StorageKey.HINT)).toBeNull();
  showHint();
  expect(hint.classList.contains('visible')).toBe(true);
  controlOf('viewport').fire('pointerdown');
  expect(hint.classList.contains('visible')).toBe(false);
  showHint();
  expect(hint.classList.contains('visible')).toBe(false);
});

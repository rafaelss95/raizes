import { afterEach, expect, test, vi } from 'vitest';
import { callApi } from '#source/client/app/api-client';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { showHint, showNotice, showToast } from '#source/client/controls/messages';
import { apiTexts } from '#source/client/texts/api-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { leavePage } from '#tests/client/controls/fakes/leave-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const LEAVE_TIME = 260;
const LONG_TIME = 60_000;
const NOTICE_TIME = 2600;
const TOAST_TIME = 4000;

afterEach(leavePage);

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

test('keeps the way back to the sign-in until it is used', async () => {
  startSampleControls();
  const reload = vi.fn<() => void>();
  vi.stubGlobal('location', { reload });
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Object.defineProperty(Response.error(), 'type', { value: 'opaqueredirect' })),
  );
  await callApi('/api/access');
  await passTime(LONG_TIME);
  expect(controlOf('notice').classList.contains('visible')).toBe(true);
  expect(controlOf('notice-text').textContent).toBe(apiTexts.sessionEnded);
  expect(controlOf('notice-undo').textContent).toBe(apiTexts.signInAgain);
  controlOf('notice-undo').click();
  expect(reload).toHaveBeenCalledOnce();
  showNotice('Changed', reload);
  expect(controlOf('notice-undo').textContent).toBe(pageCopy.undo);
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

import { afterEach, expect, test, vi } from 'vitest';
import { callApi } from '#source/client/app/api-client';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { messageState } from '#source/client/controls/message-state';
import {
  hideToast,
  showHint,
  showNotice,
  showToast,
  undoFromNotice,
} from '#source/client/controls/messages';
import { apiTexts } from '#source/client/texts/api-texts';
import { noticeTexts } from '#source/client/texts/controls-texts';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { leavePage } from '#tests/client/controls/fakes/leave-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const LONG_TIME = 60_000;
const NOTICE_TIME = 2600;
const NOTICE_WITH_UNDO_TIME = 7000;
const TOAST_TIME = 4000;

afterEach(leavePage);

test('shows a notice for a moment', async () => {
  startSampleControls();
  showNotice('Copied');
  expect(messageState.current().notice).toStrictEqual({
    isShown: true,
    text: 'Copied',
    undo: null,
    undoLabel: noticeTexts.undo,
  });
  await passTime(NOTICE_TIME);
  expect(messageState.current().notice.isShown).toBe(false);
});

test('undoes from a notice that stays longer', async () => {
  startSampleControls();
  const undo = vi.fn<() => void>();
  showNotice('Changed', undo);
  await passTime(NOTICE_TIME);
  expect(messageState.current().notice.isShown).toBe(true);
  undoFromNotice();
  expect(undo).toHaveBeenCalledOnce();
  expect(messageState.current().notice.isShown).toBe(false);
  showNotice('Changed again', undo);
  await passTime(NOTICE_WITH_UNDO_TIME);
  expect(messageState.current().notice.isShown).toBe(false);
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
  const { notice } = messageState.current();
  expect(notice.isShown).toBe(true);
  expect(notice.text).toBe(apiTexts.sessionEnded);
  expect(notice.undoLabel).toBe(apiTexts.signInAgain);
  undoFromNotice();
  expect(reload).toHaveBeenCalledOnce();
  showNotice('Changed', reload);
  expect(messageState.current().notice.undoLabel).toBe(noticeTexts.undo);
});

test('shows a toast that leaves by itself or with a click', async () => {
  startSampleControls();
  showToast('Sent');
  expect(messageState.current().toast).toStrictEqual({ isShown: true, text: 'Sent' });
  await passTime(TOAST_TIME);
  expect(messageState.current().toast.isShown).toBe(false);
  showToast('Sent again');
  hideToast();
  expect(messageState.current().toast.isShown).toBe(false);
});

test('shows the hint until the tree is touched', () => {
  startSampleControls();
  controlOf('viewport').fire('pointerdown');
  expect(storedText(StorageKey.HINT)).toBeNull();
  showHint();
  expect(messageState.current().isHintShown).toBe(true);
  controlOf('viewport').fire('pointerdown');
  expect(messageState.current().isHintShown).toBe(false);
  showHint();
  expect(messageState.current().isHintShown).toBe(false);
});

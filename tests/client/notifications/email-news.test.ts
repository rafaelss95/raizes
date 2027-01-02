import { beforeEach, expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import {
  chooseEmailNews,
  emailNewsStore,
  refreshEmailNews,
  testEmailNews,
} from '#source/client/notifications/email-news';
import { notificationsTexts } from '#source/client/texts/notifications-texts';
import { HttpStatus } from '#source/infrastructure/http-status';
import { EMAIL_NEWS_PATH } from '#source/infrastructure/wire-format';

const FAILURE = 'Not now';
const showToast = vi.fn<(text: string) => void>();
const request = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', request);
  registerPageActions({ showToast });
});

function answer(body: object, status: number = HttpStatus.SUCCESS): void {
  request.mockResolvedValueOnce(Response.json(body, { status }));
}

test('tells the choice of the person and what they may do', async () => {
  answer({ canTest: false, isAvailable: false, isOn: true });
  await refreshEmailNews();
  expect(emailNewsStore.current()).toMatchObject({ canTest: false, isAvailable: false });
  answer({ canTest: true, isAvailable: true, isOn: false });
  await refreshEmailNews();
  expect(emailNewsStore.current()).toMatchObject({ canTest: true, isAvailable: true, isOn: false });
});

test('keeps what it shows when the answer fails', async () => {
  answer({ canTest: true, isAvailable: true, isOn: true });
  await refreshEmailNews();
  answer({ error: FAILURE }, HttpStatus.FAILURE);
  await refreshEmailNews();
  expect(emailNewsStore.current()).toMatchObject({ isAvailable: true, isOn: true });
});

test('saves the choice and says what it means', async () => {
  answer({ isOn: false });
  await chooseEmailNews(false);
  expect(request).toHaveBeenLastCalledWith(
    EMAIL_NEWS_PATH,
    expect.objectContaining({ body: '{"isOn":false}', method: 'POST' }),
  );
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailOff);
  answer({ isOn: true });
  await chooseEmailNews(true);
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailOn);
});

test('keeps the new choice when an older answer comes while it is saved', async () => {
  answer({ canTest: true, isAvailable: true, isOn: true });
  await refreshEmailNews();
  const { promise, resolve } = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(promise);
  const saving = chooseEmailNews(false);
  answer({ canTest: true, isAvailable: true, isOn: true });
  await refreshEmailNews();
  resolve(Response.json({ isOn: false }));
  await saving;
  expect(emailNewsStore.current().isOn).toBe(false);
});

test('goes back to the earlier choice when it cannot be saved', async () => {
  answer({ error: FAILURE }, HttpStatus.FAILURE);
  await chooseEmailNews(false);
  expect(emailNewsStore.current()).toMatchObject({ isOn: true, isSaving: false });
  expect(showToast).toHaveBeenLastCalledWith(FAILURE);
});

test('sends a test and says how it went', async () => {
  answer({});
  const testing = testEmailNews();
  expect(emailNewsStore.current().isTesting).toBe(true);
  await testing;
  expect(emailNewsStore.current().isTesting).toBe(false);
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailTested);
  answer({ error: FAILURE }, HttpStatus.OUT_OF_SERVICE);
  await testEmailNews();
  expect(showToast).toHaveBeenLastCalledWith(FAILURE);
});

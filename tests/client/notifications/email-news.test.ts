import { beforeEach, expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { refreshEmailNews, startEmailNews } from '#source/client/notifications/email-news';
import { notificationsTexts } from '#source/client/texts/notifications-texts';
import { HttpStatus } from '#source/infrastructure/http-status';
import { EMAIL_NEWS_PATH } from '#source/infrastructure/wire-format';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, showControlsPage } from '#tests/client/controls/fakes/controls-page';

const FAILURE = 'Not now';
const showToast = vi.fn<(text: string) => void>();
const request = vi.fn<typeof fetch>();

beforeEach(() => {
  showControlsPage();
  vi.resetAllMocks();
  vi.stubGlobal('fetch', request);
  registerPageActions({ showToast });
  startEmailNews();
});

function answer(body: object, status: number = HttpStatus.SUCCESS): void {
  request.mockResolvedValueOnce(Response.json(body, { status }));
}

function isChosen(): unknown {
  return Reflect.get(controlOf('email-news-choice'), 'checked');
}

async function choose(isOn: boolean): Promise<void> {
  Object.assign(controlOf('email-news-choice'), { checked: isOn });
  controlOf('email-news-choice').fire('change');
  await settledAnswers();
}

test('shows the choice of the person only while the summary is available', async () => {
  answer({ canTest: false, isAvailable: false, isOn: true });
  await refreshEmailNews();
  expect(controlOf('email-news').hidden).toBe(true);
  answer({ canTest: false, isAvailable: true, isOn: false });
  await refreshEmailNews();
  expect(controlOf('email-news').hidden).toBe(false);
  expect(controlOf('email-news-test').hidden).toBe(true);
  expect(isChosen()).toBe(false);
  answer({ canTest: true, isAvailable: true, isOn: true });
  await refreshEmailNews();
  expect(controlOf('email-news-test').hidden).toBe(false);
  expect(isChosen()).toBe(true);
});

test('keeps what it shows when the answer fails', async () => {
  answer({ canTest: true, isAvailable: true, isOn: true });
  await refreshEmailNews();
  answer({ error: FAILURE }, HttpStatus.FAILURE);
  await refreshEmailNews();
  expect(controlOf('email-news').hidden).toBe(false);
});

test('saves the choice and says what it means', async () => {
  answer({ isOn: false });
  await choose(false);
  expect(request).toHaveBeenLastCalledWith(
    EMAIL_NEWS_PATH,
    expect.objectContaining({ body: '{"isOn":false}', method: 'POST' }),
  );
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailOff);
  answer({ isOn: true });
  await choose(true);
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailOn);
});

test('goes back to the earlier choice when it cannot be saved', async () => {
  answer({ error: FAILURE }, HttpStatus.FAILURE);
  await choose(false);
  expect(isChosen()).toBe(true);
  expect(showToast).toHaveBeenLastCalledWith(FAILURE);
});

test('sends a test and says how it went', async () => {
  const button = controlOf('email-news-test');
  answer({});
  button.fire('click');
  expect(button.disabled).toBe(true);
  await settledAnswers();
  expect(button.disabled).toBe(false);
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailTested);
  answer({ error: FAILURE }, HttpStatus.OUT_OF_SERVICE);
  button.fire('click');
  await settledAnswers();
  expect(showToast).toHaveBeenLastCalledWith(FAILURE);
});

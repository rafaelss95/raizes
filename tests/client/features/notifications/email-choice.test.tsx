import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { EmailChoice } from '#source/client/features/notifications/email-choice';
import { refreshEmailNews } from '#source/client/notifications/email-news';
import { notificationsTexts } from '#source/client/texts/notifications-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { EMAIL_NEWS_PATH } from '#source/infrastructure/wire-format';
import { settled, settledAtOnce } from '#tests/client/windows/screen-page';

const request = vi.fn<typeof fetch>();
const showToast = vi.fn<(text: string) => void>();

async function load(canTest: boolean): Promise<void> {
  vi.stubGlobal('fetch', request);
  request.mockResolvedValueOnce(Response.json({ canTest, isAvailable: true, isOn: true }));
  request.mockResolvedValueOnce(Response.json({}));
  registerPageActions({ showToast });
  await refreshEmailNews();
}

test('turns the summary by e-mail off, and waits for the answer', async () => {
  await load(false);
  render(<EmailChoice />);
  const choice = screen.getByRole('switch', { name: new RegExp(`^${pageCopy.emailNews}`, 'u') });
  expect(choice).toBeChecked();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  settledAtOnce(() => choice.click());
  expect(choice).toBeDisabled();
  await vi.waitFor(() => expect(choice).toBeEnabled());
  expect(choice).not.toBeChecked();
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailOff);
});

test('sends a test for who may ask for it', async () => {
  await load(true);
  render(<EmailChoice />);
  const button = screen.getByRole('button', { name: pageCopy.emailNewsTest });
  await settled(() => button.click());
  await vi.waitFor(() => expect(button).toBeEnabled());
  expect(request).toHaveBeenLastCalledWith(`${EMAIL_NEWS_PATH}/test`, expect.anything());
  expect(showToast).toHaveBeenLastCalledWith(notificationsTexts.emailTested);
});

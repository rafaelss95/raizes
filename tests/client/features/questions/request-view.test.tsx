import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Search } from '#source/client/family/family-types';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { SearchOutcome } from '#source/client/family/family-types';
import { REQUEST_VALUE } from '#source/client/questions/question-place';
import { requestZip } from '#source/client/questions/request-files';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { questionsTexts } from '#source/client/texts/questions-texts';
import { requestTexts } from '#source/client/texts/request-texts';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';
import { RESEARCH_REQUESTS_PATH } from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import {
  bodyText,
  openAs,
  openQuestion,
  press,
  showToast,
} from '#tests/client/questions/fakes/questions-page';
import { answered } from '#tests/client/windows/screen-page';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

vi.mock(import('#source/client/questions/request-files'), { spy: true });

const asked: Search = {
  createdAt: '2126-01-01T00:00:00Z',
  outcome: SearchOutcome.ASKED,
  personIds: ['elder'],
  text: 'Pedido 1.',
};

beforeEach(() => {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:request');
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
});

afterEach(() => answered(() => closeWindow(WindowName.QUESTIONS)));

function addAskedSearch(): void {
  const served = fetch;
  vi.stubGlobal('fetch', async (path: string, options: RequestInit): Promise<Response> => {
    const response = await served(path, options);
    if (path !== RESEARCH_REQUESTS_PATH || options.method === 'POST') {
      return response;
    }
    const body = parsedJson(await response.text());
    return Response.json({ ...(isRecord(body) ? body : {}), searches: [asked] });
  });
}

async function download(): Promise<void> {
  const link = screen.getByRole('link', { name: requestTexts.download });
  link.addEventListener('click', (event) => event.preventDefault());
  await answered(() => link.click());
}

test('offers the request only to the owner', async () => {
  await openAs(RELATIVE_EMAIL);
  expect(bodyText()).not.toContain(requestTexts.open);
  await openAs(ADMINISTRATOR_EMAIL);
  expect(bodyText()).toContain(requestTexts.open);
});

test('does not open the request to someone else by the address', async () => {
  await openAs(RELATIVE_EMAIL, REQUEST_VALUE);
  expect(bodyText()).not.toContain(requestTexts.next);
});

test('marks as asked what was downloaded, and asks again when told to', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  await press(new RegExp(requestTexts.open, 'u'));
  expect(bodyText()).toContain(requestTexts.next);
  expect(bodyText()).not.toContain(requestTexts.waiting);
  await download();
  expect(showToast).toHaveBeenCalledWith(requestTexts.marked);
  await press(questionsTexts.title);
  await press(new RegExp(requestTexts.open, 'u'));
  expect(bodyText()).toContain(requestTexts.empty);
  expect(bodyText()).toContain(requestTexts.waiting);
  const [again] = screen.getAllByRole('button', { name: requestTexts.askAgain });
  await answered(() => again?.click());
  expect(showToast).toHaveBeenLastCalledWith(requestTexts.reopened);
  expect(bodyText()).toContain(requestTexts.next);
});

test('shows a request made elsewhere as waiting, from the address too', async () => {
  await openAs(ADMINISTRATOR_EMAIL, REQUEST_VALUE, { beforeStart: addAskedSearch });
  expect(screen.getAllByRole('button', { name: requestTexts.askAgain })).toHaveLength(1);
});

test('goes back from a question to the request it was opened from', async () => {
  await openAs(ADMINISTRATOR_EMAIL, REQUEST_VALUE);
  await openQuestion('elder');
  expect(bodyText()).not.toContain(requestTexts.next);
  await press(requestTexts.title);
  expect(bodyText()).toContain(requestTexts.next);
  await press(questionsTexts.title);
  expect(bodyText()).toContain(questionsTexts.tabOpen);
});

test('says when the list does not come, and tries again', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await press(new RegExp(requestTexts.open, 'u'));
  expect(bodyText()).not.toContain(requestTexts.next);
  serveWorker(ADMINISTRATOR_EMAIL);
  await press(loadingTexts.tryAgain);
  expect(bodyText()).toContain(requestTexts.next);
});

test('says when the file cannot be put together', async () => {
  vi.mocked(requestZip).mockRejectedValueOnce(new DOMException('No room.'));
  await openAs(ADMINISTRATOR_EMAIL, REQUEST_VALUE);
  expect(bodyText()).toContain(requestTexts.failure);
  await press(loadingTexts.tryAgain);
  expect(screen.getByRole('link', { name: requestTexts.download })).toBeVisible();
});

import { expect, test, vi } from 'vitest';
import type { Family, Search } from '#source/client/family/family-types';
import { registerPageActions, pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { SearchOutcome } from '#source/client/family/family-types';
import { startQuestions } from '#source/client/questions/questions-dialog';
import { REQUEST_VALUE } from '#source/client/questions/request-screen';
import { requestTexts } from '#source/client/texts/request-texts';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';
import { RESEARCH_REQUESTS_PATH } from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { memoryStore } from '#tests/support/memory-store';
import { questionFamily } from '#tests/support/question-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FUTURE = '2126-01-01T00:00:00Z';
const showToast = vi.fn<(text: string) => void>();
const asked: Search = {
  createdAt: FUTURE,
  outcome: SearchOutcome.ASKED,
  personIds: ['elder'],
  text: 'Pedido 1.',
};

async function openAs(email: string, look: RequestLook = {}): Promise<void> {
  const { family = questionFamily(), searches = [], value = '' } = look;
  viewState.rootId = 'child';
  showToast.mockClear();
  showControlsPage();
  showAddress('');
  setFamily(family);
  serveWorker(email, memoryStore());
  addSearches(searches);
  registerPageActions({ showToast });
  startQuestions();
  await settledAnswers();
  pageAction('openQuestions')(value);
  await settledAnswers();
}

function addSearches(searches: ReadonlyArray<Search>): void {
  const served = fetch;
  vi.stubGlobal('fetch', async (path: string, options: RequestInit): Promise<Response> => {
    const response = await served(path, options);
    if (path !== RESEARCH_REQUESTS_PATH || options.method === 'POST') {
      return response;
    }
    const body = parsedJson(await response.text());
    return Response.json({ ...(isRecord(body) ? body : {}), searches });
  });
}

async function press(selector: string): Promise<void> {
  controlMatching(selector).fire('click');
  await settledAnswers();
}

function bodyText(): string {
  return controlOf('questions-body').textContent;
}

test('offers the request only to the owner', async () => {
  await openAs(RELATIVE_EMAIL);
  expect(controlsMatching('[data-request]')).toHaveLength(0);
  await openAs(ADMINISTRATOR_EMAIL);
  expect(controlsMatching('[data-request]')).toHaveLength(1);
});

test('does not open the request to someone else by the address', async () => {
  await openAs(RELATIVE_EMAIL, { value: REQUEST_VALUE });
  expect(bodyText()).not.toContain(requestTexts.next);
});

test('marks as asked what was downloaded, and asks again when told to', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  await press('[data-request]');
  expect(bodyText()).toContain(requestTexts.next);
  expect(bodyText()).not.toContain(requestTexts.waiting);
  await press('[data-element="request-save"]');
  expect(showToast).toHaveBeenCalledWith(requestTexts.marked);
  await press('[data-back]');
  await press('[data-request]');
  expect(bodyText()).toContain(requestTexts.empty);
  expect(bodyText()).toContain(requestTexts.waiting);
  await press('[data-ask-again="elder"]');
  expect(showToast).toHaveBeenLastCalledWith(requestTexts.reopened);
  expect(controlsMatching('[data-question-id="elder"]')).toHaveLength(1);
});

test('shows a request made elsewhere as waiting, from the address too', async () => {
  await openAs(ADMINISTRATOR_EMAIL, { searches: [asked], value: REQUEST_VALUE });
  expect(controlsMatching('[data-ask-again="elder"]')).toHaveLength(1);
  expect(controlsMatching('[data-question-id="elder"]')).toHaveLength(0);
});

test('goes back from a question to the request it was opened from', async () => {
  await openAs(ADMINISTRATOR_EMAIL, { value: REQUEST_VALUE });
  await press('[data-question-id="elder"]');
  expect(bodyText()).not.toContain(requestTexts.next);
  await press('[data-back]');
  expect(bodyText()).toContain(requestTexts.next);
});

test('says when the list does not come, and tries again', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await press('[data-request]');
  expect(bodyText()).not.toContain(requestTexts.next);
  serveWorker(ADMINISTRATOR_EMAIL);
  await press('[data-retry]');
  expect(bodyText()).toContain(requestTexts.next);
});

type RequestLook = { family?: Family; searches?: ReadonlyArray<Search>; value?: string };

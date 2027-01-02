import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { ignoreFailure } from '#source/client/controls/elements';
import { messageState } from '#source/client/controls/message-state';
import { undoFromNotice } from '#source/client/controls/messages';
import {
  markPageStarted,
  tellStartFailure,
  watchFailures,
} from '#source/client/site-failures/failure-watch';
import { failureNoticeTexts } from '#source/client/texts/failure-notice-texts';
import { parsedJson } from '#source/infrastructure/json-values';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { controlOf, fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { leavePage } from '#tests/client/controls/fakes/leave-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const LONG_TIME = 60_000;
const MAXIMUM_SENT_COUNT = 5;
const MANY = 8;
const PRIVATE_NAME = 'Rosa';
const TWICE = 2;
const send = vi.fn<(path: string, options: RequestInit) => Promise<Response>>();

beforeEach(() => {
  startSampleControls();
  showAddress('?person=rosa');
  send.mockReset();
  send.mockResolvedValue(new Response('{}'));
  vi.stubGlobal('fetch', send);
  watchFailures();
});

afterEach(leavePage);

function brokenAt(line: number): Error {
  const failure = new TypeError(`The page lost ${PRIVATE_NAME}.`);
  failure.stack = `TypeError: ${PRIVATE_NAME}\nat a (https://site.test/assets/main-A1.js:${String(line)}:2)`;
  return failure;
}

function isNoticeShown(): boolean {
  return messageState.current().notice.isShown;
}

function sentReports(): ReadonlyArray<unknown> {
  return send.mock.calls.map(([, { body }]) => parsedJson(typeof body === 'string' ? body : null));
}

test('sends a failure without private words, and offers to try again', () => {
  const reload = vi.fn<() => void>();
  Object.assign(location, { reload });
  markPageStarted();
  openedWindow(WindowName.BOOK);
  fireOnWindow('error', { error: brokenAt(1) });
  expect(sentReports()).toStrictEqual([
    { message: '', name: 'TypeError', places: 'main-A1.js:1:2', screen: 'book', version: '' },
  ]);
  expect(messageState.current().notice.text).toBe(failureNoticeTexts.text);
  undoFromNotice();
  expect(reload).toHaveBeenCalledOnce();
});

test('sends the same failure once, and few of them', () => {
  markPageStarted();
  fireOnWindow('unhandledrejection', { reason: brokenAt(1) });
  ignoreFailure(brokenAt(1));
  expect(send).toHaveBeenCalledOnce();
  for (let line = 0; line < MANY; line += 1) {
    ignoreFailure(brokenAt(line));
  }
  expect(send).toHaveBeenCalledTimes(MAXIMUM_SENT_COUNT);
});

test('sends again what the network lost', async () => {
  send.mockRejectedValueOnce(new TypeError('Load failed.'));
  ignoreFailure(brokenAt(1));
  await passTime(0);
  ignoreFailure(brokenAt(1));
  expect(send).toHaveBeenCalledTimes(TWICE);
});

test('does not repeat the notice at every failure', async () => {
  markPageStarted();
  ignoreFailure(brokenAt(1));
  await passTime(LONG_TIME);
  expect(isNoticeShown()).toBe(false);
  ignoreFailure(brokenAt(1));
  expect(isNoticeShown()).toBe(true);
});

test.each([
  ['nothing', null],
  ['a lost connection', new TypeError('Failed to fetch.')],
  ['what the person canceled', new DOMException('Share canceled.', 'AbortError')],
])('says nothing about %s', (_name, failure) => {
  markPageStarted();
  ignoreFailure(failure);
  expect(send).not.toHaveBeenCalled();
  expect(isNoticeShown()).toBe(false);
});

test('leaves out what is not of the site', () => {
  markPageStarted();
  fireOnWindow('error', { error: new TypeError('An extension of the browser failed.') });
  fireOnWindow('error', { error: null });
  expect(send).not.toHaveBeenCalled();
});

test('covers a page that did not start', () => {
  expect(pageRoot().dataset.isWatched).toBe('true');
  tellStartFailure(brokenAt(1));
  expect(sentReports()).toMatchObject([{ screen: 'start' }]);
  expect(controlOf('start-failure').hidden).toBe(false);
  expect(isNoticeShown()).toBe(false);
  tellStartFailure(new TypeError('Failed to fetch.'));
  expect(send).toHaveBeenCalledOnce();
});

import { beforeEach, expect, test, vi } from 'vitest';
import { FAILURE_START } from '#source/client/page/failure-start';
import { controlOf, fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

const send = vi.fn<(path: string, options: RequestInit) => Promise<Response>>(() =>
  Promise.resolve(new Response('{}')),
);
const broken = {
  colno: 3,
  error: { name: 'SyntaxError' },
  filename: 'https://site.test/assets/main-A1.js',
  lineno: 1,
};

beforeEach(async () => {
  startSampleControls();
  send.mockClear();
  vi.stubGlobal('fetch', send);
  await import(`data:text/javascript,${encodeURIComponent(FAILURE_START)}//${crypto.randomUUID()}`);
});

test('shows a message when the script of the page breaks', () => {
  fireOnWindow('error', broken);
  expect(controlOf('start-failure').hidden).toBe(false);
  const bodies = send.mock.calls.map(([, { body }]) => body);
  expect(bodies).toStrictEqual([expect.stringContaining('/assets/main-A1.js:1:3')]);
});

test('stays out of the way once the page watches itself', () => {
  pageRoot().dataset.isWatched = 'true';
  fireOnWindow('error', broken);
  expect(controlOf('start-failure').hidden).toBe(true);
  expect(send).not.toHaveBeenCalled();
});

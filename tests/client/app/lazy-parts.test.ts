import type { Mock } from 'vitest';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { LazyPart } from '#source/client/app/lazy-parts';
import type { PreparationStep } from '#source/client/app/preparation-step';
import { loadParts, loadPartsInTurn, startParts } from '#source/client/app/lazy-parts';
import {
  closeWindow,
  registerWindow,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { messageState } from '#source/client/controls/message-state';
import { undoFromNotice } from '#source/client/controls/messages';
import { setFamily } from '#source/client/family/family-store';
import { listenToFailures } from '#source/client/site-failures/failure-listener';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { leavePage } from '#tests/client/controls/fakes/leave-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';
import { sampleFamily } from '#tests/support/sample-family';

const FIRST_PART_TIME = 51;
const LONG_TIME = 1000;
const TWICE = 2;
const SLOW_TIME = 500;

function peoplePart(): PeoplePart {
  const openPeople = vi.fn<(value?: string) => void>();
  const start = vi.fn<() => void>(() => {
    registerPageActions({ openPeople });
    registerWindow(WindowName.PEOPLE, { close: vi.fn<() => void>(), open: openPeople });
  });
  const load = vi.fn<LazyPart['load']>(() => Promise.resolve(start));
  return {
    load,
    openPeople,
    part: { actions: ['openPeople'], load, windowName: WindowName.PEOPLE },
    start,
  };
}

function noticeText(): string {
  return messageState.current().notice.text;
}

function serve(answer: () => Promise<Response>): Mock<(address: string) => void> {
  showAddress('');
  const assign = vi.fn<(address: string) => void>();
  Object.assign(location, { assign });
  vi.stubGlobal('fetch', answer);
  return assign;
}

beforeEach(() => {
  startSampleControls();
  setFamily(sampleFamily);
});

afterEach(leavePage);

test('opens a window that loads on the first tap', async () => {
  const { load, openPeople, part, start } = peoplePart();
  const afterStart = vi.fn<() => void>();
  startParts([part], afterStart);
  expect(load).not.toHaveBeenCalled();
  pageAction('openPeople')('lago');
  await passTime(0);
  expect(start).toHaveBeenCalledOnce();
  expect(afterStart).toHaveBeenCalledTimes(TWICE);
  expect(openPeople).toHaveBeenCalledExactlyOnceWith('lago');
  pageAction('openPeople')();
  expect(openPeople).toHaveBeenCalledTimes(TWICE);
  expect(load).toHaveBeenCalledOnce();
});

test('opens a window of the address that has not loaded', async () => {
  const { openPeople, part } = peoplePart();
  startParts([part], vi.fn<() => void>());
  showWindow(WindowName.PEOPLE, 'lago');
  await passTime(0);
  expect(openPeople).toHaveBeenCalledExactlyOnceWith('lago');
});

test('forgets a window that closes before it loads', async () => {
  const { openPeople, part, start } = peoplePart();
  startParts([part], vi.fn<() => void>());
  showWindow(WindowName.PEOPLE, 'lago');
  closeWindow(WindowName.PEOPLE);
  await passTime(0);
  expect(start).toHaveBeenCalledOnce();
  expect(openPeople).not.toHaveBeenCalled();
});

test('starts a part that loaded before the page', async () => {
  const { openPeople, part, start } = peoplePart();
  await loadParts([part]);
  start.mockClear();
  startParts([part], vi.fn<() => void>());
  expect(start).toHaveBeenCalledOnce();
  pageAction('openPeople')();
  expect(openPeople).toHaveBeenCalledOnce();
});

test('starts a part once when two taps wait for it', async () => {
  const { openPeople, part, start } = peoplePart();
  startParts([part], vi.fn<() => void>());
  pageAction('openPeople')();
  pageAction('openPeople')();
  await passTime(0);
  expect(start).toHaveBeenCalledOnce();
  expect(openPeople).toHaveBeenCalledTimes(TWICE);
});

test('loads the other parts one after the other', async () => {
  const [first, second] = [peoplePart(), peoplePart()];
  startParts([first.part, second.part], vi.fn<() => void>());
  const loading = loadPartsInTurn([first.part, second.part], LONG_TIME);
  expect(first.load).not.toHaveBeenCalled();
  await passTime(LONG_TIME);
  expect(first.start).toHaveBeenCalledOnce();
  expect(second.load).not.toHaveBeenCalled();
  await passTime(LONG_TIME);
  await loading;
  expect(second.start).toHaveBeenCalledOnce();
});

test('prepares each part a little at a time, before the next one', async () => {
  const [first, second] = [peoplePart(), peoplePart()];
  const now = vi.spyOn(performance, 'now').mockReturnValue(0);
  const longStep = vi.fn<() => void>(() => {
    now.mockReturnValue(LONG_TIME);
  });
  const nextStep = vi.fn<() => void>();
  const prepare = (): Promise<ReadonlyArray<PreparationStep>> =>
    Promise.resolve([longStep, nextStep]);
  const loading = loadPartsInTurn([{ ...first.part, prepare }, second.part], 0);
  await passTime(FIRST_PART_TIME);
  expect(longStep).toHaveBeenCalledOnce();
  expect(nextStep).not.toHaveBeenCalled();
  await passTime(LONG_TIME);
  await loading;
  expect(nextStep).toHaveBeenCalledOnce();
  expect(second.load).toHaveBeenCalledAfter(nextStep);
});

test('goes on to the next part when the preparation fails', async () => {
  const [first, second] = [peoplePart(), peoplePart()];
  const broken: LazyPart = {
    ...first.part,
    prepare: () => Promise.reject(new TypeError('The family is broken.')),
  };
  const loading = loadPartsInTurn([broken, second.part], 0);
  await passTime(LONG_TIME);
  await loading;
  expect(second.load).toHaveBeenCalledOnce();
});

test('tells about a part that breaks when it starts, and tries it again', async () => {
  const tell = vi.fn<(failure: unknown) => void>();
  listenToFailures(tell);
  const { openPeople, part, start } = peoplePart();
  const failure = new TypeError('The part is broken.');
  start.mockImplementationOnce(() => {
    throw failure;
  });
  startParts([part], vi.fn<() => void>());
  await loadParts([part]);
  expect(tell).toHaveBeenCalledExactlyOnceWith(failure);
  pageAction('openPeople')('lago');
  await passTime(0);
  expect(openPeople).toHaveBeenCalledExactlyOnceWith('lago');
});

test('says that a slow window is on its way', async () => {
  const { load, openPeople, part, start } = peoplePart();
  const { promise, resolve } = Promise.withResolvers<() => void>();
  load.mockReturnValue(promise);
  startParts([part], vi.fn<() => void>());
  pageAction('openPeople')();
  await passTime(SLOW_TIME);
  expect(noticeText()).toBe(lazyPartsTexts.opening);
  resolve(start);
  await passTime(0);
  expect(openPeople).toHaveBeenCalledOnce();
});

test('tries again after the network comes back', async () => {
  const { load, openPeople, part } = peoplePart();
  load.mockRejectedValueOnce(new TypeError('The network is down.'));
  startParts([part], vi.fn<() => void>());
  pageAction('openPeople')('lago');
  await passTime(0);
  expect(noticeText()).toBe(lazyPartsTexts.failure);
  expect(messageState.current().notice.undoLabel).toBe(lazyPartsTexts.tryAgain);
  expect(openPeople).not.toHaveBeenCalled();
  undoFromNotice();
  await passTime(0);
  expect(openPeople).toHaveBeenCalledExactlyOnceWith('lago');
});

test('opens the new version of the site at the same window', async () => {
  const assign = serve(() => Promise.resolve(new Response()));
  const { load, part } = peoplePart();
  load.mockRejectedValue(new TypeError('The file left the site.'));
  startParts([part], vi.fn<() => void>());
  pageAction('openPeople')('lago');
  await passTime(0);
  expect(assign).not.toHaveBeenCalled();
  undoFromNotice();
  await passTime(0);
  expect(assign).toHaveBeenCalledExactlyOnceWith('?view=canopy&people=lago');
});

test('keeps the page while the site is out of reach', async () => {
  const assign = serve(() => Promise.reject(new TypeError('The network is down.')));
  const { load, part } = peoplePart();
  load.mockRejectedValue(new TypeError('The network is down.'));
  startParts([{ ...part, windowName: null }], vi.fn<() => void>());
  pageAction('openPeople')();
  await passTime(0);
  undoFromNotice();
  await passTime(0);
  expect(assign).not.toHaveBeenCalled();
  expect(messageState.current().notice.isShown).toBe(true);
  serve(() => Promise.resolve(new Response()));
  undoFromNotice();
  await passTime(0);
  expect(noticeText()).toBe(lazyPartsTexts.newVersion);
  undoFromNotice();
  await passTime(0);
  expect(Reflect.get(location, 'assign')).toHaveBeenCalledExactlyOnceWith('?view=canopy');
});

type PeoplePart = {
  load: Mock<LazyPart['load']>;
  openPeople: Mock<(value?: string) => void>;
  part: LazyPart;
  start: Mock<() => void>;
};

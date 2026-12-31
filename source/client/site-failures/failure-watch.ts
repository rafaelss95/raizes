import type { FailureWords } from '#source/infrastructure/failure-words';
import { jsonOptions } from '#source/client/app/api-client';
import { openWindows } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { confirmOpenForms } from '#source/client/dialogs/discard-confirmation';
import { elementOf } from '#source/client/page/dom';
import { listenToFailures } from '#source/client/site-failures/failure-listener';
import { failureNoticeTexts } from '#source/client/texts/failure-notice-texts';
import { failureWords } from '#source/infrastructure/failure-words';
import { isRecord, valueAt } from '#source/infrastructure/json-values';
import { SITE_FAILURES_PATH, START_SCREEN } from '#source/infrastructure/wire-format';

const MAXIMUM_SENT_COUNT = 5;
const NOTICE_PAUSE_IN_MILLISECONDS = 30_000;
const NETWORK_PATTERN =
  /dynamically imported module|failed to fetch|load failed|module script|network/iu;
const SITE_SCRIPT = '/assets/';
const expectedNames = new Set<unknown>([
  'AbortError',
  'MissingFileError',
  'NotAllowedError',
  'SupersededError',
  'TimeoutError',
]);
const watch: Watch = { isPageStarted: false, noticeAt: 0, sent: new Set() };

export function markPageStarted(): void {
  watch.isPageStarted = true;
}

export function tellStartFailure(failure: unknown): void {
  if (!isExpected(failure)) {
    report(failure);
  }
  elementOf('start-failure', HTMLElement).hidden = false;
}

export function watchFailures(): void {
  Object.assign(watch, { isPageStarted: false, noticeAt: 0, sent: new Set() });
  document.documentElement.dataset.isWatched = 'true';
  listenToFailures(noteFailure);
  addEventListener('error', ({ error }) => {
    noteSiteFailure(error);
  });
  addEventListener('unhandledrejection', ({ reason }) => {
    noteSiteFailure(reason);
  });
}

function isExpected(failure: unknown): boolean {
  return (
    !isRecord(failure) ||
    expectedNames.has(failure.name) ||
    NETWORK_PATTERN.test(String(failure.message))
  );
}

function noteFailure(failure: unknown): void {
  if (isExpected(failure)) {
    return;
  }
  report(failure);
  if (watch.isPageStarted && Date.now() - watch.noticeAt >= NOTICE_PAUSE_IN_MILLISECONDS) {
    watch.noticeAt = Date.now();
    pageAction('showNotice')(failureNoticeTexts.text, reloadPage, failureNoticeTexts.tryAgain);
  }
}

function noteSiteFailure(failure: unknown): void {
  if (String(valueAt(failure, 'stack')).includes(SITE_SCRIPT)) {
    noteFailure(failure);
  }
}

function reloadPage(): void {
  confirmOpenForms(() => {
    location.reload();
  });
}

function report(failure: unknown): void {
  const words = failureWords(failure);
  const key = JSON.stringify(words);
  if (watch.sent.has(key) || watch.sent.size >= MAXIMUM_SENT_COUNT) {
    return;
  }
  watch.sent.add(key);
  send(words).catch(ignoreFailure);
}

async function send({ message, name, places }: FailureWords): Promise<void> {
  const options = jsonOptions('POST', {
    message,
    name,
    places: places.join(' '),
    screen: shownScreen(),
    version: document.querySelector<HTMLMetaElement>('meta[name="version"]')?.content ?? '',
  });
  try {
    await fetch(SITE_FAILURES_PATH, { ...options, keepalive: true, redirect: 'manual' });
  } catch {
    watch.sent.delete(JSON.stringify({ message, name, places }));
  }
}

function shownScreen(): string {
  return watch.isPageStarted ? ([...openWindows().keys()].at(-1) ?? viewState.view) : START_SCREEN;
}

type Watch = { isPageStarted: boolean; noticeAt: number; sent: Set<string> };

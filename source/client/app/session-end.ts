import type { Visitor } from '#source/client/access/access-client';
import { loadVisitor } from '#source/client/access/access-client';
import { isGuestPage } from '#source/client/app/guest-page';
import { ignoreFailure } from '#source/client/controls/elements';

const RETRY_WAIT_IN_MILLISECONDS = 60_000;
const SECOND_IN_MILLISECONDS = 1000;
const SPARE_IN_MILLISECONDS = 1000;

export function watchSessionEnd(visitor: Promise<Visitor>): void {
  watch(visitor).catch(ignoreFailure);
}

function askServer(): void {
  location.reload();
}

async function untilOnline(): Promise<void> {
  do {
    await new Promise((resolve) => {
      setTimeout(resolve, RETRY_WAIT_IN_MILLISECONDS);
    });
  } while (!navigator.onLine);
}

function waitForEnd(sessionSeconds: number): void {
  const wait = sessionSeconds * SECOND_IN_MILLISECONDS + SPARE_IN_MILLISECONDS;
  const end = Date.now() + wait;
  setTimeout(askServer, wait);
  document.addEventListener('visibilitychange', () => {
    if (Date.now() >= end) {
      askServer();
    }
  });
}

async function watch(visitor: Promise<Visitor>): Promise<void> {
  const { sessionSeconds } = await visitor;
  if (sessionSeconds != null) {
    waitForEnd(sessionSeconds);
  } else if (isGuestPage()) {
    await untilOnline();
    const { sessionSeconds: secondAnswer } = await loadVisitor();
    if (secondAnswer == null) {
      askServer();
    } else {
      waitForEnd(secondAnswer);
    }
  }
}

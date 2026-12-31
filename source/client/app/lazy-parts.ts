import type { WindowName } from '#source/client/app/open-windows';
import type { PageActions } from '#source/client/app/page-actions';
import { openWindows, registerWindow, showWindow } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { shownAddress } from '#source/client/app/page-address';
import { ignoreFailure } from '#source/client/controls/elements';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';

const PAUSE_IN_MILLISECONDS = 50;
const SLOW_LOADING_IN_MILLISECONDS = 400;
const loaded = new Map<LazyPart, StartPart>();
const page: PageStart = { afterStart: null };
const waited = new Set<LazyPart>();

export async function loadParts(parts: ReadonlyArray<LazyPart>): Promise<void> {
  await Promise.allSettled(parts.map((part) => loadPart(part)));
}

export async function loadPartsInTurn(
  parts: ReadonlyArray<LazyPart>,
  delay: number,
): Promise<void> {
  await pause(delay);
  for (const part of parts) {
    await loadParts([part]);
    await pause(PAUSE_IN_MILLISECONDS);
  }
}

export function startParts(parts: ReadonlyArray<LazyPart>, afterStart: () => void): void {
  page.afterStart = afterStart;
  for (const part of parts) {
    const start = loaded.get(part);
    if (start == null) {
      registerPlaceholders(part);
    } else {
      start();
    }
  }
  afterStart();
}

async function isSiteReachable(): Promise<boolean> {
  try {
    await fetch(location.pathname, { cache: 'no-store', method: 'HEAD', redirect: 'manual' });
    return true;
  } catch {
    return false;
  }
}

async function loadPart(part: LazyPart): Promise<void> {
  if (loaded.has(part)) {
    return;
  }
  const start = await part.load();
  if (loaded.has(part)) {
    return;
  }
  loaded.set(part, start);
  if (page.afterStart != null) {
    start();
    page.afterStart();
  }
}

function pause(duration: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, duration);
  });
}

function registerPlaceholders(part: LazyPart): void {
  const { actions, windowName } = part;
  const placeholders = actions.map((name): readonly [string, Placeholder] => [
    name,
    (...values): void => {
      const [value] = values;
      const run = (): void => {
        Reflect.apply(pageAction(name), undefined, values);
      };
      runLoaded(part, { run, value: typeof value === 'string' ? value : '' }).catch(ignoreFailure);
    },
  ]);
  const actionsByName: Partial<PageActions> = Object.fromEntries<Placeholder>(placeholders);
  registerPageActions(actionsByName);
  if (windowName != null) {
    registerWindow(windowName, {
      close: () => {
        waited.delete(part);
      },
      open: (value) => {
        const run = (): void => {
          showWindow(windowName, value);
        };
        runLoaded(part, { run, value }).catch(ignoreFailure);
      },
    });
  }
}

async function retry(part: LazyPart, request: PartRequest): Promise<void> {
  try {
    await loadPart(part);
  } catch {
    if (await isSiteReachable()) {
      location.assign(addressWith(part, request));
    } else {
      showFailure(part, request);
    }
    return;
  }
  request.run();
}

function addressWith({ windowName }: LazyPart, { value }: PartRequest): string {
  return windowName == null
    ? shownAddress()
    : shownAddress(new Map([...openWindows(), [windowName, value]]));
}

async function runLoaded(part: LazyPart, request: PartRequest): Promise<void> {
  waited.add(part);
  const slowLoading = setTimeout(() => {
    pageAction('showNotice')(lazyPartsTexts.opening);
  }, SLOW_LOADING_IN_MILLISECONDS);
  try {
    await loadPart(part);
  } catch {
    showFailure(part, request);
    return;
  } finally {
    clearTimeout(slowLoading);
  }
  if (waited.has(part)) {
    request.run();
  }
}

function showFailure(part: LazyPart, request: PartRequest): void {
  const tryAgain = (): void => {
    retry(part, request).catch(ignoreFailure);
  };
  pageAction('showNotice')(lazyPartsTexts.failure, tryAgain, lazyPartsTexts.tryAgain);
}

export type LazyPart = {
  readonly actions: ReadonlyArray<keyof PageActions>;
  readonly load: () => Promise<StartPart>;
  readonly windowName: WindowName | null;
};

type PageStart = { afterStart: (() => void) | null };

type PartRequest = { run: () => void; value: string };

type Placeholder = (...values: ReadonlyArray<unknown>) => void;

export type StartPart = () => void;

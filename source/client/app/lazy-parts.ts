import type { WindowName } from '#source/client/app/open-windows';
import type { PageActions } from '#source/client/app/page-actions';
import type { PreparationStep } from '#source/client/app/preparation-step';
import { openWindows, registerWindow, showWindow } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { shownAddress } from '#source/client/app/page-address';
import { ignoreFailure } from '#source/client/controls/elements';
import { loadReadingTexts } from '#source/client/family/reading-texts-client';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';
import { confirmOpenForms } from '#source/client/windows/discard-confirmation';
import { MissingFileError } from '#source/errors/missing-file-error';
import { UnreadTextsError } from '#source/errors/unread-texts-error';

const LONGEST_TURN_IN_MILLISECONDS = 8;
const PAUSE_IN_MILLISECONDS = 50;
const REST_IN_MILLISECONDS = 16;
const SLOW_LOADING_IN_MILLISECONDS = 400;
const broken = new Set<LazyPart>();
const loaded = new Map<LazyPart, StartPart>();
const page: PageStart = { afterStart: null };
const waited = new Set<LazyPart>();

export async function loadParts(parts: ReadonlyArray<LazyPart>): Promise<void> {
  await Promise.all(
    parts.map(async (part) => {
      try {
        await loadPart(part);
      } catch (error) {
        tellBrokenPart(part, error);
      }
    }),
  );
}

export async function explainMissingFile({ address, onRetry }: MissingFile): Promise<void> {
  if (await isSiteReachable()) {
    pageAction('showNotice')(
      lazyPartsTexts.newVersion,
      () => confirmOpenForms(() => location.assign(address())),
      lazyPartsTexts.update,
    );
  } else {
    offerRetry(onRetry);
  }
}

export async function loadPartsInTurn(
  parts: ReadonlyArray<LazyPart>,
  delay: number,
): Promise<void> {
  await pause(delay);
  for (const part of parts) {
    await loadParts([part]);
    await pause(PAUSE_IN_MILLISECONDS);
    await preparePart(part);
  }
}

export async function neededFile<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    throw new MissingFileError('A file of the page did not load', { cause: error });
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
  const [start] = await Promise.all([part.load(), part.needsTexts === true && loadReadingTexts()]);
  if (loaded.has(part)) {
    return;
  }
  loaded.set(part, start);
  if (page.afterStart == null) {
    return;
  }
  try {
    start();
    page.afterStart();
    broken.delete(part);
  } catch (error) {
    broken.add(part);
    loaded.delete(part);
    throw error;
  }
}

function offerRetry(onRetry: () => void): void {
  pageAction('showNotice')(lazyPartsTexts.failure, onRetry, lazyPartsTexts.tryAgain);
}

function pause(duration: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, duration);
  });
}

async function preparePart({ prepare }: LazyPart): Promise<void> {
  try {
    await runInTurn((await prepare?.()) ?? []);
  } catch (error) {
    ignoreFailure(error);
  }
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
        const run = (): void => showWindow(windowName, value);
        runLoaded(part, { run, value }).catch(ignoreFailure);
      },
    });
  }
}

function addressWith({ windowName }: LazyPart, { value }: PartRequest): string {
  return windowName == null
    ? shownAddress()
    : shownAddress(new Map([...openWindows(), [windowName, value]]));
}

async function runLoaded(part: LazyPart, request: PartRequest): Promise<void> {
  waited.add(part);
  const slowLoading = setTimeout(
    () => pageAction('showNotice')(lazyPartsTexts.opening),
    SLOW_LOADING_IN_MILLISECONDS,
  );
  try {
    await loadPart(part);
  } catch (error) {
    if (tellBrokenPart(part, error)) {
      return;
    }
    const onRetry = (): void => {
      runLoaded(part, request).catch(ignoreFailure);
    };
    if (!(error instanceof UnreadTextsError)) {
      await explainMissingFile({ address: () => addressWith(part, request), onRetry });
    } else if (!error.isExplained) {
      offerRetry(onRetry);
    }
    return;
  } finally {
    clearTimeout(slowLoading);
  }
  if (waited.has(part)) {
    request.run();
  }
}

async function runInTurn(steps: ReadonlyArray<PreparationStep>): Promise<void> {
  let startedAt = performance.now();
  for (const step of steps) {
    step();
    if (performance.now() - startedAt >= LONGEST_TURN_IN_MILLISECONDS) {
      await pause(REST_IN_MILLISECONDS);
      startedAt = performance.now();
    }
  }
}

function tellBrokenPart(part: LazyPart, error: unknown): boolean {
  const isBroken = broken.has(part);
  if (isBroken) {
    ignoreFailure(error);
  }
  return isBroken;
}

export type LazyPart = {
  readonly actions: ReadonlyArray<keyof PageActions>;
  readonly load: () => Promise<StartPart>;
  readonly needsTexts?: boolean;
  readonly prepare?: () => Promise<ReadonlyArray<PreparationStep>>;
  readonly windowName: WindowName | null;
};

type MissingFile = { address: () => string; onRetry: () => void };

type PageStart = { afterStart: (() => void) | null };

type PartRequest = { run: () => void; value: string };

type Placeholder = (...values: ReadonlyArray<unknown>) => void;

export type StartPart = () => void;

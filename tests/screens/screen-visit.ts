import type { Page, Request } from '@playwright/test';
import { expect } from '@playwright/test';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { randomUUID } from 'node:crypto';
import type { Scene } from '#tests/screens/scenes';
import { StorageKey } from '#source/client/app/browser-storage';
import { BusyPageError } from '#tests/screens/busy-page-error';
import { SCREEN_MOMENT } from '#tests/screens/frozen-clock';
import { VisitorRole } from '#tests/screens/visitor-role';

const CHECK_INTERVAL_IN_MILLISECONDS = 100;
const LATE_PARTS_IN_MILLISECONDS = 1000;
const QUIET_IN_MILLISECONDS = 300;
const seenKeys = [StorageKey.HINT, StorageKey.OPENING, StorageKey.TOUR];
const waiting = new WeakMap<Page, Set<Request>>();

export async function openScene(page: Page, scene: Scene): Promise<void> {
  await openScreen(page, scene.address, scene);
  for (const step of scene.steps ?? []) {
    await step(page);
    await settledScreen(page);
  }
}

export async function openScreen(
  page: Page,
  address: string,
  visit: ScreenVisit = {},
): Promise<void> {
  if (waiting.has(page)) {
    await page.goto('about:blank');
  }
  await page.clock.setFixedTime(instantFrom(SCREEN_MOMENT));
  await prepareVisit(page, visit);
  await watchTimers(page);
  await page.goto(`/${address}`);
  await settledScreen(page, LATE_PARTS_IN_MILLISECONDS);
}

export async function prepareVisit(
  page: Page,
  { role = VisitorRole.OWNER, stored = {}, storedKeys = seenKeys }: ScreenVisit = {},
): Promise<void> {
  const requests = new Set<Request>();
  waiting.set(page, requests);
  page.on('request', (request) => requests.add(request));
  page.on('requestfinished', (request) => requests.delete(request));
  page.on('requestfailed', (request) => requests.delete(request));
  await page.setExtraHTTPHeaders({ 'x-screen-visit': `${role}:${randomUUID()}` });
  const entries = { ...Object.fromEntries(storedKeys.map((key) => [key, 'seen'])), ...stored };
  await page.addInitScript(
    ({ kept, modulus, multiplier, resourceCount }: StartState) => {
      performance.setResourceTimingBufferSize(resourceCount);
      let seed = 1;
      Math.random = (): number => {
        seed = (seed * multiplier) % modulus;
        return seed / modulus;
      };
      for (const [key, text] of Object.entries(kept)) {
        if (localStorage.getItem(key) != null) {
          continue;
        }
        localStorage.setItem(key, text);
      }
    },
    { kept: entries, modulus: 2_147_483_647, multiplier: 16_807, resourceCount: 5000 },
  );
}

export async function settledScreen(page: Page, quietTime = QUIET_IN_MILLISECONDS): Promise<void> {
  let quietSince = Number.POSITIVE_INFINITY;
  let remaining = '';
  const quietness = expect
    .poll(
      async () => {
        const timerCount = await page.evaluate<number>('globalThis.pendingTimers?.size ?? 0');
        const addresses = await awaitedAddresses(page);
        const isQuiet = (quietTime === 0 || timerCount === 0) && addresses.length === 0;
        remaining = `${String(timerCount)} timers and the requests [${addresses.join(', ')}]`;
        const now = performance.now();
        quietSince = isQuiet ? Math.min(quietSince, now) : Number.POSITIVE_INFINITY;
        return now - quietSince;
      },
      { intervals: [CHECK_INTERVAL_IN_MILLISECONDS], timeout: 45_000 },
    )
    .toBeGreaterThanOrEqual(quietTime);
  try {
    await quietness;
  } catch (error) {
    throw new BusyPageError(remaining, error);
  }
  await expect(page.getByRole('main')).not.toHaveAttribute('aria-busy', 'true');
}

async function awaitedAddresses(page: Page): Promise<ReadonlyArray<string>> {
  const addresses = [...(waiting.get(page) ?? [])].map((request) => request.url());
  const arrived = await page.evaluate(
    (awaited) =>
      awaited.filter(
        (address) =>
          address.includes('/assets/') && performance.getEntriesByName(address).length > 0,
      ),
    addresses,
  );
  const arrivedAddresses = new Set(arrived);
  return addresses.filter((address) => !arrivedAddresses.has(address));
}

export async function watchTimers(page: Page): Promise<void> {
  await page.addInitScript(
    ({ deepest, longest }) => {
      const pendingTimers = new Set<number>();
      const clearNative = clearTimeout;
      const setNative = setTimeout;
      let depth = 0;
      const clear = (timer?: number): void => {
        pendingTimers.delete(Number(timer));
        clearNative(timer);
      };
      const set = (run: unknown, wait = 0, ...values: ReadonlyArray<unknown>): number => {
        const timerDepth = depth + 1;
        const timer = Number(
          setNative(() => {
            depth = timerDepth;
            try {
              if (typeof run === 'function') {
                Reflect.apply(run, globalThis, values);
              }
            } finally {
              depth = 0;
              pendingTimers.delete(timer);
            }
          }, wait),
        );
        if (wait <= longest && timerDepth <= deepest) {
          pendingTimers.add(timer);
        }
        return timer;
      };
      Object.assign(globalThis, { clearTimeout: clear, pendingTimers, setTimeout: set });
    },
    { deepest: 3, longest: 4000 },
  );
}

export type ScreenVisit = {
  role?: VisitorRole;
  stored?: Readonly<Record<string, string>>;
  storedKeys?: ReadonlyArray<StorageKey>;
};

type StartState = {
  kept: Readonly<Record<string, string>>;
  modulus: number;
  multiplier: number;
  resourceCount: number;
};

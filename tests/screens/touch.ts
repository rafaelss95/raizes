import type { CDPSession, Page } from '@playwright/test';

enum TouchStage {
  END = 'touchEnd',
  MOVE = 'touchMove',
  START = 'touchStart',
}

const MOVE_COUNT = 8;
const MOVE_TIME_IN_MILLISECONDS = 16;

export async function swipe(page: Page, from: TouchPoint, to: TouchPoint): Promise<void> {
  await glide(page, [{ from, to }]);
}

export async function pinch(page: Page, center: TouchPoint, spread: TouchSpread): Promise<void> {
  const { from, to } = spread;
  await glide(page, [
    { from: { x: center.x - from, y: center.y }, to: { x: center.x - to, y: center.y } },
    { from: { x: center.x + from, y: center.y }, to: { x: center.x + to, y: center.y } },
  ]);
}

export async function hold(page: Page, point: TouchPoint): Promise<() => Promise<void>> {
  const session = await page.context().newCDPSession(page);
  await touch(session, TouchStage.START, [point]);
  return async () => {
    await touch(session, TouchStage.END, []);
    await session.detach();
  };
}

async function glide(page: Page, paths: ReadonlyArray<TouchPath>): Promise<void> {
  const session = await page.context().newCDPSession(page);
  await touch(session, TouchStage.START, pointsAt(paths, 0));
  for (let move = 1; move <= MOVE_COUNT; move += 1) {
    await touch(session, TouchStage.MOVE, pointsAt(paths, move / MOVE_COUNT));
    await page.clock.runFor(MOVE_TIME_IN_MILLISECONDS);
  }
  await touch(session, TouchStage.END, []);
  await session.detach();
}

function pointsAt(paths: ReadonlyArray<TouchPath>, progress: number): ReadonlyArray<TouchPoint> {
  return paths.map(({ from, to }) => ({
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
  }));
}

async function touch(
  session: CDPSession,
  type: TouchStage,
  points: ReadonlyArray<TouchPoint>,
): Promise<void> {
  await session.send('Input.dispatchTouchEvent', { touchPoints: [...points], type });
}

type TouchPath = { from: TouchPoint; to: TouchPoint };

export type TouchPoint = { x: number; y: number };

type TouchSpread = { from: number; to: number };

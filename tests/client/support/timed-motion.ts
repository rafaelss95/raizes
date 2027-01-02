import { MotionGlobalConfig } from 'motion/react';
import { expect, vi } from 'vitest';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';

const FRAME_IN_MILLISECONDS = 16;
const FRAMES_BETWEEN_LOOKS = 4;
const STARTED_OPACITY = 0.01;

export async function opacityLater(element: HTMLElement): Promise<number> {
  for (let frame = 0; frame < FRAMES_BETWEEN_LOOKS; frame += 1) {
    await nextFrame();
  }
  return Number(element.style.opacity);
}

export async function startedMotion(element: HTMLElement): Promise<void> {
  await vi.waitFor(async () => {
    await nextFrame();
    expect(Number(element.style.opacity)).toBeGreaterThan(STARTED_OPACITY);
  });
}

export function startTimedMotion(): void {
  MotionGlobalConfig.skipAnimations = false;
  vi.useFakeTimers({ toFake: ['performance'] });
  preferMotion(MotionPreference.FREE);
}

export function stopTimedMotion(): void {
  MotionGlobalConfig.skipAnimations = true;
  vi.useRealTimers();
}

async function nextFrame(): Promise<void> {
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
}

const ALLOWED_SLOW_FRAMES = 5;
const LONGEST_FRAME_IN_SECONDS = 0.05;
const MILLISECONDS_PER_SECOND = 1000;
const PAUSE_IN_MILLISECONDS = 400;
const SHARPNESS_STEP = 0.5;
const SLOW_FRAME_IN_MILLISECONDS = 30;

export function adjustedPace({ sharpness, slowFrameCount }: FramePace, elapsed: number): FramePace {
  const isSlow = elapsed > SLOW_FRAME_IN_MILLISECONDS && elapsed < PAUSE_IN_MILLISECONDS;
  const counted = isSlow ? slowFrameCount + 1 : Math.max(0, slowFrameCount - 1);
  if (counted <= ALLOWED_SLOW_FRAMES || sharpness <= 1) {
    return { sharpness, slowFrameCount: counted };
  }
  return { sharpness: Math.max(1, sharpness - SHARPNESS_STEP), slowFrameCount: 0 };
}

export function filmSeconds(elapsed: number): number {
  return Math.min(LONGEST_FRAME_IN_SECONDS, Math.max(0, elapsed / MILLISECONDS_PER_SECOND));
}

export type FramePace = { sharpness: number; slowFrameCount: number };

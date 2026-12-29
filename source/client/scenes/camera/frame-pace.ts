const LONGEST_FRAME_IN_SECONDS = 0.05;
const MILLISECONDS_PER_SECOND = 1000;

export function adjustedPace({ sharpness, slowFrameCount }: FramePace, elapsed: number): FramePace {
  const isSlow = elapsed > 30 && elapsed < 400;
  const counted = isSlow ? slowFrameCount + 1 : Math.max(0, slowFrameCount - 1);
  if (counted <= 5 || sharpness <= 1) {
    return { sharpness, slowFrameCount: counted };
  }
  return { sharpness: Math.max(1, sharpness - 0.5), slowFrameCount: 0 };
}

export function filmSeconds(elapsed: number): number {
  return Math.min(LONGEST_FRAME_IN_SECONDS, Math.max(0, elapsed / MILLISECONDS_PER_SECOND));
}

export type FramePace = { sharpness: number; slowFrameCount: number };

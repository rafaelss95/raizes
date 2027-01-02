import { useAnimationFrame } from 'motion/react';

export function useFrames(draw: (now: number, elapsed: number) => void): void {
  useAnimationFrame(draw);
}

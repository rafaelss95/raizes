import { useAnimationFrame } from 'motion/react';

export function useFrames(draw: (now: number) => void): void {
  useAnimationFrame(draw);
}

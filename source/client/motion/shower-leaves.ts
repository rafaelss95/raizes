import { seededNoise } from '#source/client/motion/seeded-noise';

const leafColors = ['var(--mother-side)', 'var(--father-side)', 'var(--golden-leaf)'];

export function showerLeaves(): ReadonlyArray<FallingLeaf> {
  return [...Array.from({ length: 42 }).keys()].map((index) => ({
    angle: 240 + seededNoise('spin', index) * 520,
    color: leafColors[index % leafColors.length] ?? '',
    delay: seededNoise('start', index) * 1.5,
    drift: (seededNoise('side', index) - 0.5) * 160,
    duration: 2.6 + seededNoise('duration', index) * 1.6,
    id: String(index),
    left: `${(seededNoise('x', index) * 100).toFixed(1)}%`,
  }));
}

type FallingLeaf = {
  angle: number;
  color: string;
  delay: number;
  drift: number;
  duration: number;
  id: string;
  left: string;
};

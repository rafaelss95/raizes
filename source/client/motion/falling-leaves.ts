import { Store } from '#source/client/app/store';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { isMotionReduced } from '#source/client/page/dom';

const showerColors = ['var(--mother-side)', 'var(--father-side)', '#c9a24b'];
export const leafShower = new Store<LeafShower | null>(null);

export function backgroundLeaves(): ReadonlyArray<BackgroundLeaf> {
  return [...Array.from({ length: 9 }).keys()].map((index) => ({
    color: `var(--monogram-${index % 2 === 0 ? 'father' : 'mother'})`,
    delay: `${(-seededNoise('leaf', index) * 22).toFixed(1)}s`,
    drift: `${String(Math.round((seededNoise('drift', index) - 0.5) * 180))}px`,
    duration: `${(15 + seededNoise('duration', index) * 11).toFixed(1)}s`,
    left: `${String(4 + index * 11)}%`,
  }));
}

export function dropLeaves(target: Element, leafCount: number): void {
  if (!isMotionReduced()) {
    const number = (leafShower.current()?.number ?? 0) + 1;
    leafShower.change({ leaves: showerLeaves(leafCount), number, target });
  }
}

export function forgetShower(): void {
  leafShower.change(null);
}

function showerLeaves(leafCount: number): ReadonlyArray<ShowerLeaf> {
  return [...Array.from({ length: leafCount }).keys()].map((index) => ({
    angle: 240 + seededNoise('spin', index) * 520,
    color: showerColors[index % showerColors.length] ?? '',
    delay: seededNoise('start', index) * 1.5,
    drift: (seededNoise('side', index) - 0.5) * 160,
    duration: 2.6 + seededNoise('duration', index) * 1.6,
    left: `${(seededNoise('x', index) * 100).toFixed(1)}%`,
  }));
}

type BackgroundLeaf = {
  color: string;
  delay: string;
  drift: string;
  duration: string;
  left: string;
};

type LeafShower = { leaves: ReadonlyArray<ShowerLeaf>; number: number; target: Element };

type ShowerLeaf = {
  angle: number;
  color: string;
  delay: number;
  drift: number;
  duration: number;
  left: string;
};

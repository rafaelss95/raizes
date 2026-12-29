import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { Point } from '#source/client/motion/curves';

const FORK_COUNT = 5;
const LEAF_PATH = 'M0 0C3.500-4.600 10-5.200 16 0 10 5.200 3.500 4.600 0 0Z';
const tones = ['deep', 'light', 'plain'] as const;
const RIGHT_ANGLE = 90;
const TURN = 0.618;
const crown = { x: 160, y: 0 };
const roots = [
  'M160 214C150 222 128 221 104 232',
  'M160 214C156 226 143 231 132 243',
  'M160 214C161 228 160 236 161 248',
  'M160 214C165 226 178 231 190 243',
  'M160 214C170 222 194 221 217 232',
];
const drifting = [
  { delay: 0, x: 92, y: 96 },
  { delay: 1.3, x: 222, y: 84 },
  { delay: 2.4, x: 128, y: 70 },
  { delay: 3.5, x: 196, y: 112 },
];
const times = { branches: 0.1, leaves: 0.3, roots: 0.01, step: 0.06, trunk: 0.04 };

export function growingTreeHtml(): string {
  const limbs = limbsFrom({
    angle: -RIGHT_ANGLE,
    fork: 0,
    from: { x: 160, y: 216 },
    length: 62,
    seed: 1,
    width: 11,
  });
  const leaves = limbs.flatMap((limb) => leavesOf(limb).map((leaf) => leafHtml(leaf)));
  const rootsHtml = roots.map((path) =>
    strokeHtml('tree-root', path, { from: times.roots, width: 3 }),
  );
  const falling = drifting.map(
    ({ delay, x, y }) =>
      `<g transform="translate(${String(x)} ${String(y)})"><path class="tree-drift" style="animation-delay:${String(delay)}s" d="${LEAF_PATH}"/></g>`,
  );
  return `<svg class="growing-tree" viewBox="20 -22 280 276" aria-hidden="true"><ellipse class="tree-glow" cx="160" cy="104" rx="126" ry="92"/><path class="tree-ground" d="M44 216H276"/><path class="tree-progress" d="M44 216H276"/>${rootsHtml.join('')}<g class="tree-crown">${limbs.map((limb) => limbHtml(limb)).join('')}${leaves.join('')}</g>${falling.join('')}</svg>`;
}

export function growTree(tree: HTMLElement, share: number): void {
  for (const part of tree.querySelectorAll<SVGElement>('[data-from]')) {
    part.dataset.grown = String((numberOrNull(part.dataset.from ?? '') ?? 0) <= share);
  }
  for (const line of tree.querySelectorAll<SVGElement>('.tree-progress')) {
    line.style.transform = `scaleX(${String(share)})`;
  }
}

function leafHtml({ angle, at, seed, size }: Leaf): string {
  const side = at.x < crown.x ? 'father' : 'mother';
  const tone = tones[seed % tones.length] ?? 'plain';
  const from = times.leaves + fraction(seed) * (1 - times.leaves);
  return `<g transform="translate(${place(at)}) rotate(${angle.toFixed(0)}) scale(${size.toFixed(2)})"><path class="tree-leaf" data-from="${from.toFixed(3)}" data-side="${side}" data-tone="${tone}" d="${LEAF_PATH}"/></g>`;
}

function leavesOf({ angle, end, fork, seed, start }: Limb): ReadonlyArray<Leaf> {
  if (fork < FORK_COUNT - 2) {
    return [];
  }
  const isLast = fork === FORK_COUNT - 1;
  const spots = isLast ? [0.35, 0.65, 1, 1] : [0.55];
  return spots.map((position, index) => {
    const own = seed * spots.length + index;
    const lean = (index % 2 === 0 ? -1 : 1) * (28 + fraction(own) * 34);
    return {
      angle: angle + lean,
      at: { x: start.x + (end.x - start.x) * position, y: start.y + (end.y - start.y) * position },
      seed: own,
      size: 0.72 + fraction(own * 3) * 0.4,
    };
  });
}

function limbHtml({ bend, end, fork, start, width }: Limb): string {
  const from = fork === 0 ? times.trunk : times.branches + (fork - 1) * times.step;
  const path = `M${place(start)}Q${place(bend)} ${place(end)}`;
  return strokeHtml('tree-limb', path, { from, width });
}

function limbsFrom(shoot: Shoot): ReadonlyArray<Limb> {
  const { angle, fork, from, length, seed, width } = shoot;
  if (fork === FORK_COUNT) {
    return [];
  }
  const end = pointAt(from, angle, length);
  const bend = pointAt(from, angle + (fraction(seed) - 0.5) * 36, length / 2);
  const spread = 21 + fraction(seed * 5) * 9;
  const branches = [-1, 1].flatMap((side, index) =>
    limbsFrom({
      angle: angle + side * spread + (angle + RIGHT_ANGLE) * 0.12,
      fork: fork + 1,
      from: end,
      length: length * (0.74 + fraction(seed * 7 + index) * 0.12),
      seed: seed * 2 + index,
      width: width * 0.62,
    }),
  );
  return [{ angle, bend, end, fork, seed, start: from, width }, branches].flat();
}

function fraction(seed: number): number {
  return (seed * TURN) % 1;
}

function place({ x, y }: Point): string {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function pointAt({ x, y }: Point, angle: number, length: number): Point {
  const radians = (angle * Math.PI) / (RIGHT_ANGLE * 2);
  return { x: x + Math.cos(radians) * length, y: y + Math.sin(radians) * length };
}

function strokeHtml(name: string, path: string, { from, width }: Stroke): string {
  return `<path class="${name}" data-from="${from.toFixed(3)}" pathLength="1" stroke-width="${width.toFixed(1)}" d="${path}"/>`;
}

type Leaf = { angle: number; at: Point; seed: number; size: number };

type Limb = {
  angle: number;
  bend: Point;
  end: Point;
  fork: number;
  seed: number;
  start: Point;
  width: number;
};

type Shoot = {
  angle: number;
  fork: number;
  from: Point;
  length: number;
  seed: number;
  width: number;
};

type Stroke = { from: number; width: number };

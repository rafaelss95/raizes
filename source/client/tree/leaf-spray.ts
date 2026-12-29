import type { Point } from '#source/client/motion/curves';

const DEGREES_PER_RADIAN = 57.2958;
const HASH_FACTOR = 31;
const HASH_LIMIT = 9973;
const HASH_START = 7;
const INDEX_FACTOR = 131;
const INK_RANGE = 2.99;
const LEAF_SPACING = 10;
const MINIMUM_LEAVES = 3;
const spray = {
  angle: 0.62,
  angleSpread: 0.3,
  curve: 1.1,
  half: 0.5,
  inkSeed: 60,
  lastSize: 0.86,
  middle: 0.55,
  size: 0.98,
  sizeLoss: 0.3,
  sizeSeed: 30,
  sizeSpread: 0.28,
  sizeStart: 0.86,
  start: 0.22,
  turnSeed: 4,
};
export const inkPalettes = {
  dark: {
    fatherLeaves: ['#64836e', '#7f9c87', '#4d6a57'],
    groove: '#6d5d4b',
    limb: '#a08c74',
    motherLeaves: ['#9c8258', '#b59a6c', '#7d6743'],
    neutralLeaves: ['#7b8170', '#949a87', '#62675a'],
  },
  light: {
    fatherLeaves: ['#6f8d78', '#8aa48f', '#54725e'],
    groove: '#8d7a66',
    limb: '#5b4a3a',
    motherLeaves: ['#a98d5f', '#bfa679', '#8f7348'],
    neutralLeaves: ['#8c927f', '#a3a894', '#747a68'],
  },
};

export function leafSprayHtml({ angle, color, inks, length, seed, x, y }: LeafSpray): string {
  const curve = (seededRandom(seed, 1) - spray.half) * spray.curve;
  const end = { x: x + Math.cos(angle) * length, y: y + Math.sin(angle) * length };
  const reach = length * spray.middle;
  const middle = { x: x + Math.cos(angle - curve) * reach, y: y + Math.sin(angle - curve) * reach };
  const stem = { end, middle, start: { x, y } };
  const count = Math.max(MINIMUM_LEAVES, Math.round(length / LEAF_SPACING));
  const leaves = [...Array.from({ length: count }).keys()].map((index) =>
    leafHtml({ count, index: index + 1, inks, seed, stem }),
  );
  return `<path d="M ${x.toFixed(1)} ${y.toFixed(1)} Q ${middle.x.toFixed(1)} ${middle.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}" fill="none" stroke="${color}" stroke-width="1.1" stroke-linecap="round"/>${leaves.join('')}`;
}

export function seededRandom(text: string, seedIndex: number): number {
  let hash = HASH_START + seedIndex * INDEX_FACTOR;
  for (const letter of text) {
    hash = (hash * HASH_FACTOR + (letter.codePointAt(0) ?? 0)) % HASH_LIMIT;
  }
  return hash / HASH_LIMIT;
}

function leafHtml({ count, index, inks, seed, stem }: Leaf): string {
  const { end, middle, start } = stem;
  const progress = spray.start + ((1 - spray.start) * index) / count;
  const remaining = 1 - progress;
  const along = (axis: keyof Point): number =>
    remaining * remaining * start[axis] +
    2 * remaining * progress * middle[axis] +
    progress * progress * end[axis];
  const slope = (axis: keyof Point): number =>
    2 * remaining * (middle[axis] - start[axis]) + 2 * progress * (end[axis] - middle[axis]);
  const isLast = index === count;
  const side = index % 2 === 0 ? -1 : 1;
  const turn =
    side * (spray.angle + spray.angleSpread * seededRandom(seed, index + spray.turnSeed));
  const direction = Math.atan2(slope('y'), slope('x')) + (isLast ? 0 : turn);
  const size =
    (isLast ? spray.lastSize : spray.size - spray.sizeLoss * progress) *
    (spray.sizeStart + spray.sizeSpread * seededRandom(seed, index + spray.sizeSeed));
  const ink = inks[Math.floor(seededRandom(seed, index + spray.inkSeed) * INK_RANGE)] ?? '';
  return `<use href="#engraving-leaf" transform="translate(${along('x').toFixed(1)} ${along('y').toFixed(1)}) rotate(${(direction * DEGREES_PER_RADIAN).toFixed(0)}) scale(${size.toFixed(2)})" fill="${ink}"/>`;
}

export type LeafSpray = {
  angle: number;
  color: string;
  inks: ReadonlyArray<string>;
  length: number;
  seed: string;
  x: number;
  y: number;
};

type Leaf = { count: number; index: number; inks: ReadonlyArray<string>; seed: string; stem: Stem };

type Stem = { end: Point; middle: Point; start: Point };

import type { Point } from '#source/client/motion/curves';
import { seededNoise } from '#source/client/motion/seeded-noise';

const ARC_CONTROL = 0.5523;
const ROUND_END = 0.01;

export function ellipsePath({ x, y }: Point, across: number, down: number): string {
  const nearX = across * ARC_CONTROL;
  const nearY = down * ARC_CONTROL;
  const curve = (...places: ReadonlyArray<readonly [number, number]>): string =>
    `C${places.map(([offsetX, offsetY]) => `${placed(x + offsetX)} ${placed(y + offsetY)}`).join(' ')}`;
  return [
    `M${placed(x - across)} ${placed(y)}`,
    curve([-across, -nearY], [-nearX, -down], [0, -down]),
    curve([nearX, -down], [across, -nearY], [across, 0]),
    curve([across, nearY], [nearX, down], [0, down]),
    curve([-nearX, down], [-across, nearY], [-across, 0]),
    'Z',
  ].join('');
}

export function leafPath({ x, y }: Point, angle: number, length: number): string {
  const cosine = Math.cos(angle) * length;
  const sine = Math.sin(angle) * length;
  const at = (along: number, aside: number): string =>
    `${placed(x + along * cosine - aside * sine)} ${placed(y + along * sine + aside * cosine)}`;
  return `M${at(0, 0)}C${at(0.18, -0.3)} ${at(0.62, -0.34)} ${at(1, 0)}C${at(0.62, 0.34)} ${at(0.18, 0.3)} ${at(0, 0)}Z`;
}

export function linePath(points: ReadonlyArray<Point>): string {
  return `M${points.map(({ x, y }) => `${placed(x)} ${placed(y)}`).join('L')}`;
}

export function noiseFrom(seed: string): Noise {
  let index = 0;
  const next = (): number => {
    index += 1;
    return seededNoise(seed, index);
  };
  return {
    between: (low, high) => low + next() * (high - low),
    chance: (share) => next() < share,
    pick: <T>(items: readonly [T, ...ReadonlyArray<T>]): T => {
      const [first] = items;
      return items[Math.floor(next() * items.length)] ?? first;
    },
    spread: (reach) => (next() + next() + next() - 1.5) * reach,
  };
}

export function rectanglePath(x: number, y: number, width: number, height: number): string {
  return `M${placed(x)} ${placed(y)}H${placed(x + width)}V${placed(y + height)}H${placed(x)}Z`;
}

export function roundLinePath(points: ReadonlyArray<Point>): string {
  if (points.length === 2) {
    return `${linePath(points)}Z`;
  }
  const ends = [points.at(0), points.at(-1)].map((end) =>
    end == null ? '' : `${linePath([end, { x: end.x + ROUND_END, y: end.y }])}Z`,
  );
  return `${linePath(points)}${ends.join('')}`;
}

function placed(value: number): string {
  return value.toFixed(2);
}

export type Noise = {
  between: (low: number, high: number) => number;
  chance: (share: number) => boolean;
  pick: <T>(items: readonly [T, ...ReadonlyArray<T>]) => T;
  spread: (reach: number) => number;
};

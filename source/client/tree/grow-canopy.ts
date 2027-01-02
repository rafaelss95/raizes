import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import type { WorldArea } from '#source/client/tree/world-area';
import { arrivingEasing, linearEasing, springEasing } from '#source/client/design-system/easing';
import { playMotion } from '#source/client/design-system/element-motion';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { worldElement } from '#source/client/page/areas';
import { drawnSprays, MOST_GROWING_SPRAYS } from '#source/client/tree/canopy-foliage';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { currentScene } from '#source/client/tree/canopy-world';
import { limbKey } from '#source/client/tree/scene-part';
import { isInArea } from '#source/client/tree/world-area';
import { greatest, least } from '#source/domain/extremes';

const LEVEL_MILLISECONDS = 230;
const MOST_LEVELS = 9;
const strokeEasing = [0.5, 0, 0.2, 1] as const;

export function drawnKeys(): ReadonlySet<string> {
  const { limbs = [], links = [] } = currentScene() ?? {};
  const keys = [limbs.map(({ look }) => look.limb), links.map(({ look }) => look)];
  return new Set([keys.flat().map((pair) => limbKey(pair)), ...drawnSprays()].flat());
}

export function growCanopy(
  delayMilliseconds = 0,
  known: ReadonlySet<string> | null = null,
  area: WorldArea | null = null,
): void {
  const canopy = currentCanopy();
  if (canopy == null) {
    return;
  }
  const newLimbs = newElements('.limb', known);
  const newStrokes = newElements('[data-stroke]', known);
  const base = known == null ? delayMilliseconds + 180 : 60;
  const levels = [newLimbs, newStrokes].flat().map((element) => levelOf(element));
  const firstLevel = known == null ? 0 : Math.min(MOST_LEVELS, least(levels));
  const delayOf = (level: number): number =>
    base + Math.max(0, level - firstLevel) * LEVEL_MILLISECONDS;
  const shown = new Set(
    canopy.limbs.flatMap(({ childId, parentId, points }) =>
      isInArea(area, points) ? [`${parentId}>${childId}`] : [],
    ),
  );
  const isShown = (element: HTMLElement | SVGElement): boolean => shown.has(drawnKey(element));
  growLimbs(
    newLimbs.filter((limb) => isShown(limb)),
    newStrokes.filter((stroke) => isShown(stroke)),
    delayOf,
  );
  const newSprays = [...drawnSprays()].filter((seed) => known?.has(seed) !== true);
  if (newSprays.length > MOST_GROWING_SPRAYS) {
    revealLeaves(base);
  } else {
    growSprays(newElements('.spray', known), delayOf);
  }
  if (known == null) {
    growTrunk(delayMilliseconds);
    growCards(canopy, delayMilliseconds, delayOf);
  }
}

function drawnKey({ dataset }: HTMLElement | SVGElement): string {
  return dataset.seed ?? `${dataset.parent ?? ''}>${dataset.child ?? ''}`;
}

function elementsOf(selector: string): ReadonlyArray<HTMLElement | SVGElement> {
  return [...worldElement().querySelectorAll<HTMLElement | SVGElement>(selector)].filter(
    ({ classList }) => !classList.contains('away'),
  );
}

function growCards(
  { placedPeople }: CanopyLayout,
  delayMilliseconds: number,
  delayOf: (level: number) => number,
): void {
  for (const element of elementsOf('[data-spouse]')) {
    const level = Math.max(0, (numberOrNull(element.dataset.spouse) ?? 0) - 1);
    playMotion(
      element,
      { opacity: [0, 1] },
      { curve: arrivingEasing, delay: delayOf(level) + 520, duration: 360 },
    );
  }
  const placedById = new Map(placedPeople.map((placed) => [placed.id, placed]));
  for (const element of elementsOf('.card')) {
    const { id = '' } = element.dataset;
    const level = Math.abs(placedById.get(id)?.level ?? 0);
    const luck = seededNoise(id, 3) * 90;
    playMotion(
      element,
      { opacity: [0, 1, 1], transform: ['translateY(14px) scale(.7)', 'none'] },
      {
        curve: springEasing,
        delay: level === 0 ? delayMilliseconds + 80 : delayOf(level - 1) + 260 + luck,
        duration: 560,
        opacityTimes: [0, 0.5, 1],
      },
    );
  }
  const highestLevel = greatest(placedPeople.map((placed) => placed.level));
  const delay = delayOf(Math.min(5, highestLevel)) + 260;
  for (const element of elementsOf('.bud, .link-tag, .vacancy')) {
    playMotion(
      element,
      { opacity: [0, 1], transform: ['scale(.4)', 'none'] },
      { curve: springEasing, delay, duration: 420 },
    );
  }
}

function growLimbs(
  limbs: ReadonlyArray<HTMLElement | SVGElement>,
  strokes: ReadonlyArray<HTMLElement | SVGElement>,
  delayOf: (level: number) => number,
): void {
  for (const element of limbs) {
    const isStem = element.dataset.parent === element.dataset.child;
    playMotion(
      element,
      { opacity: [0, 1, 1], transform: ['scale(0)', 'none'] },
      {
        delay: delayOf(levelOf(element)) + (isStem ? 0 : 90),
        duration: 620,
        opacityTimes: [0, 0.2, 1],
      },
    );
  }
  for (const element of strokes) {
    const delay = delayOf(levelOf(element));
    if (element.hasAttribute('stroke-dasharray')) {
      const opacity = numberOrNull(element.getAttribute('opacity')) ?? 1;
      playMotion(
        element,
        { opacity: [0, opacity] },
        { curve: arrivingEasing, delay, duration: 560 },
      );
    } else {
      playMotion(
        element,
        { strokeDasharray: ['1 1', '1 1'], strokeDashoffset: [-1, 0] },
        { curve: strokeEasing, delay, duration: 560 },
      );
    }
  }
}

function growSprays(
  sprays: ReadonlyArray<HTMLElement | SVGElement>,
  delayOf: (level: number) => number,
): void {
  for (const element of sprays) {
    const luck = seededNoise(element.dataset.seed ?? '', 7);
    playMotion(
      element,
      { opacity: [0, 1, 1], transform: [`rotate(${luck > 0.5 ? 34 : -34}deg) scale(0)`, 'none'] },
      {
        curve: springEasing,
        delay: delayOf(levelOf(element)) + 260 + luck * 320,
        duration: 780,
        opacityTimes: [0, 0.3, 1],
      },
    );
  }
}

function growTrunk(delay: number): void {
  for (const element of elementsOf('.trunk')) {
    playMotion(
      element,
      { opacity: [0, 1], transform: ['scale(.5, 0)', 'none'] },
      { delay, duration: 520 },
    );
  }
}

function levelOf({ dataset }: HTMLElement | SVGElement): number {
  return Math.abs(numberOrNull(dataset.treeLevel) ?? 0);
}

function newElements(
  selector: string,
  known: ReadonlySet<string> | null,
): ReadonlyArray<HTMLElement | SVGElement> {
  return elementsOf(selector).filter((element) => known?.has(drawnKey(element)) !== true);
}

function revealLeaves(base: number): void {
  for (const leaves of elementsOf('.leaves')) {
    playMotion(
      leaves,
      { opacity: [0, 1] },
      { curve: linearEasing, delay: base + 400, duration: 900 },
    );
  }
}

import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import type { WorldArea } from '#source/client/tree/world-area';
import { SPRING_EASING } from '#source/client/motion/easing';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { worldElement } from '#source/client/page/areas';
import { animateFromOrigin } from '#source/client/tree/animate-origin';
import { drawnSprays, MOST_GROWING_SPRAYS } from '#source/client/tree/canopy-foliage';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { isInArea } from '#source/client/tree/world-area';

const LEVEL_MILLISECONDS = 230;
const MOST_LEVELS = 9;

export function drawnKeys(): ReadonlySet<string> {
  const limbs = elementsOf('.limb, [data-stroke]').map((element) => drawnKey(element));
  return new Set([limbs, ...drawnSprays()].flat());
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
  const firstLevel = known == null ? 0 : Math.min(MOST_LEVELS, ...levels);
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
  return [...worldElement().querySelectorAll<HTMLElement | SVGElement>(selector)];
}

function growCards(
  { placedPeople }: CanopyLayout,
  delayMilliseconds: number,
  delayOf: (level: number) => number,
): void {
  for (const element of elementsOf('[data-spouse]')) {
    const level = Math.max(0, (numberOrNull(element.dataset.spouse) ?? 0) - 1);
    element.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: delayOf(level) + 520,
      duration: 360,
      easing: 'ease-out',
      fill: 'backwards',
    });
  }
  const placedById = new Map(placedPeople.map((placed) => [placed.id, placed]));
  for (const element of elementsOf('.card')) {
    const { id = '' } = element.dataset;
    const level = Math.abs(placedById.get(id)?.level ?? 0);
    const luck = seededNoise(id, 3) * 90;
    element.animate(
      [
        { opacity: 0, transform: 'translateY(14px) scale(.7)' },
        { offset: 0.5, opacity: 1 },
        { opacity: 1, transform: 'none' },
      ],
      {
        delay: level === 0 ? delayMilliseconds + 80 : delayOf(level - 1) + 260 + luck,
        duration: 560,
        easing: SPRING_EASING,
        fill: 'backwards',
      },
    );
  }
  const highestLevel = Math.max(...placedPeople.map((placed) => placed.level));
  const delay = delayOf(Math.min(5, highestLevel)) + 260;
  for (const element of elementsOf('.bud, .link-tag, .vacancy')) {
    element.animate(
      [
        { opacity: 0, transform: 'scale(.4)' },
        { opacity: 1, transform: 'none' },
      ],
      { delay, duration: 420, easing: SPRING_EASING, fill: 'backwards' },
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
    animateFromOrigin(
      element,
      [
        { opacity: 0, transform: 'scale(0)' },
        { offset: 0.2, opacity: 1 },
        { opacity: 1, transform: 'none' },
      ],
      { delay: delayOf(levelOf(element)) + (isStem ? 0 : 90), duration: 620 },
    );
  }
  for (const element of strokes) {
    if (element.hasAttribute('stroke-dasharray')) {
      const timing = { delay: delayOf(levelOf(element)), duration: 560 };
      element.animate([{ opacity: 0 }, {}], { ...timing, easing: 'ease-out', fill: 'backwards' });
      continue;
    }
    element.setAttribute('pathLength', '1');
    element.animate(
      [
        { strokeDasharray: '1 1', strokeDashoffset: -1 },
        { strokeDasharray: '1 1', strokeDashoffset: 0 },
      ],
      {
        delay: delayOf(levelOf(element)),
        duration: 560,
        easing: 'cubic-bezier(.5,0,.2,1)',
        fill: 'backwards',
      },
    );
  }
}

function growSprays(
  sprays: ReadonlyArray<HTMLElement | SVGElement>,
  delayOf: (level: number) => number,
): void {
  for (const element of sprays) {
    const luck = seededNoise(element.dataset.seed ?? '', 7);
    animateFromOrigin(
      element,
      [
        { opacity: 0, transform: `rotate(${luck > 0.5 ? 34 : -34}deg) scale(0)` },
        { offset: 0.3, opacity: 1 },
        { opacity: 1, transform: 'none' },
      ],
      { delay: delayOf(levelOf(element)) + 260 + luck * 320, duration: 780, easing: SPRING_EASING },
    );
  }
}

function growTrunk(delayMilliseconds: number): void {
  for (const element of elementsOf('.trunk')) {
    animateFromOrigin(
      element,
      [
        { opacity: 0, transform: 'scale(.5, 0)' },
        { opacity: 1, transform: 'none' },
      ],
      { delay: delayMilliseconds, duration: 520 },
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
  worldElement()
    .querySelector('.leaves')
    ?.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: base + 400,
      duration: 900,
      fill: 'backwards',
    });
}

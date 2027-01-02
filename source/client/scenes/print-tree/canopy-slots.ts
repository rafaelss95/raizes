import type { Point } from '#source/client/motion/curves';
import { findPerson } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';

const FATHER_STEP = 'f';
const LAST_GENERATION = 5;
const MOTHER_STEP = 'm';
const places = new Map<string, Point>([
  ['', { x: 210, y: 424 }],
  ['f', { x: 162, y: 360 }],
  ['m', { x: 258, y: 360 }],
  ['ff', { x: 141, y: 302 }],
  ['fm', { x: 178, y: 204 }],
  ['mf', { x: 246, y: 244 }],
  ['mm', { x: 282, y: 306 }],
  ['fff', { x: 99, y: 346 }],
  ['ffm', { x: 97, y: 272 }],
  ['fmf', { x: 121, y: 212 }],
  ['fmm', { x: 168, y: 139 }],
  ['mff', { x: 252, y: 139 }],
  ['mfm', { x: 303, y: 208 }],
  ['mmf', { x: 326, y: 270 }],
  ['mmm', { x: 321, y: 346 }],
  ['ffff', { x: 64, y: 388 }],
  ['fffm', { x: 41, y: 343 }],
  ['ffmf', { x: 39, y: 297 }],
  ['ffmm', { x: 48, y: 252 }],
  ['fmff', { x: 63, y: 208 }],
  ['fmfm', { x: 86, y: 166 }],
  ['fmmf', { x: 117, y: 122 }],
  ['fmmm', { x: 178, y: 70 }],
  ['mfff', { x: 242, y: 70 }],
  ['mffm', { x: 303, y: 122 }],
  ['mfmf', { x: 334, y: 166 }],
  ['mfmm', { x: 357, y: 208 }],
  ['mmff', { x: 372, y: 252 }],
  ['mmfm', { x: 381, y: 297 }],
  ['mmmf', { x: 379, y: 343 }],
  ['mmmm', { x: 356, y: 388 }],
]);

export function canopySlots(rootId: string): ReadonlyArray<CanopySlot> {
  return slotsFrom(rootId, '');
}

function slotsFrom(personId: string | null, steps: string): ReadonlyArray<CanopySlot> {
  const generation = steps.length + 1;
  const { x, y } = places.get(steps) ?? { x: 0, y: 0 };
  const person = findPerson(personId ?? '');
  const slot = {
    generation,
    parentSteps: steps.slice(0, -1),
    personId: person?.id ?? null,
    side: sideOf(steps),
    steps,
    x,
    y,
  };
  if (generation === LAST_GENERATION) {
    return [slot];
  }
  return [
    slot,
    slotsFrom(person?.father ?? null, `${steps}${FATHER_STEP}`),
    slotsFrom(person?.mother ?? null, `${steps}${MOTHER_STEP}`),
  ].flat();
}

function sideOf(steps: string): FamilySide | null {
  if (steps.length === 0) {
    return null;
  }
  return steps.startsWith(FATHER_STEP) ? FamilySide.FATHER : FamilySide.MOTHER;
}

export type CanopySlot = Point & SlotPlace;

type SlotPlace = {
  generation: number;
  parentSteps: string;
  personId: string | null;
  side: FamilySide | null;
  steps: string;
};

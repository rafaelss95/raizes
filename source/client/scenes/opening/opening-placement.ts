import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { parentIds } from '#source/client/family/relatives';
import { widthInLetters } from '#source/client/page/text-width';
import { SceneSide } from '#source/client/scenes/opening/night-colors';

const LETTER_PIXELS = 7.1;
const NAME_GAP_IN_PIXELS = 5;
const SPACING = 54;

export function distinctPersonCount(people: ReadonlyArray<Pick<PlacedPerson, 'id'>>): number {
  return new Set(people.map(({ id }) => id)).size;
}

export function parentSide(id: string, parentId: string): SceneSide {
  return personOf(id).father === parentId ? SceneSide.FATHER : SceneSide.MOTHER;
}

export function placedAncestors(
  id: string,
  level = 0,
  side = SceneSide.ROOT,
): ReadonlyArray<PlacedPerson> {
  const branches = parentIds(id).map((parentId) =>
    placedAncestors(parentId, level + 1, level === 0 ? parentSide(id, parentId) : side),
  );
  const [first = [], second = []] = branches;
  const person = { childIndex: null, endCount: endCountOf(branches), id, level, side, x: 0 };
  if (second.length === 0) {
    const [parent] = first;
    return [person, ...attached(first, 1, loneParentShift(parent?.side ?? side))];
  }
  const distance = distanceBetween(first, second);
  const placed = [
    attached(first, 1, -distance / 2),
    attached(second, first.length + 1, distance / 2),
  ];
  return [person, ...placed.flat()];
}

export function shortName(id: string): string {
  const [word = ''] = firstName(id).split(' ');
  return word;
}

function attached(
  branchPeople: ReadonlyArray<PlacedPerson>,
  offset: number,
  shift: number,
): ReadonlyArray<PlacedPerson> {
  return branchPeople.map((person) => ({
    ...person,
    childIndex: person.childIndex == null ? 0 : person.childIndex + offset,
    x: person.x + shift,
  }));
}

function distanceBetween(
  left: ReadonlyArray<PlacedPerson>,
  right: ReadonlyArray<PlacedPerson>,
): number {
  const distances = left.flatMap((person) =>
    right.flatMap((other) =>
      other.level === person.level ? [person.x - other.x + gapBetween(person, other)] : [],
    ),
  );
  return Math.max(SPACING, ...distances);
}

function gapBetween(first: PlacedPerson, second: PlacedPerson): number {
  const letters = widthInLetters(shortName(first.id)) + widthInLetters(shortName(second.id));
  return Math.max(SPACING, letters * LETTER_PIXELS + NAME_GAP_IN_PIXELS);
}

function loneParentShift(side: SceneSide): number {
  switch (side) {
    case SceneSide.FATHER:
      return -16;
    case SceneSide.MOTHER:
    case SceneSide.ROOT:
      return 16;
  }
}

function endCountOf(branches: ReadonlyArray<ReadonlyArray<PlacedPerson>>): number {
  let count = 0;
  for (const [parent] of branches) {
    count += parent?.endCount ?? 0;
  }
  return Math.max(1, count);
}

export type PlacedPerson = {
  childIndex: number | null;
  endCount: number;
  id: string;
  level: number;
  side: SceneSide;
  x: number;
};

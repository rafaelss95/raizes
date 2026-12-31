import type { CanopyItem, Limb, PlacedPerson } from '#source/client/tree/canopy-types';
import { cardSize, isMiniLevel, levelTop, miniCardSize } from '#source/client/tree/canopy-measures';
import {
  CanopySide,
  CardSetting,
  ItemKind,
  LimbPart,
  PersonRole,
} from '#source/client/tree/canopy-types';

const COLLISION_TOLERANCE = 0.01;
const ROW_CLEARANCE = 30;

export function clearanceBetween(
  first: ReadonlyArray<CanopyItem>,
  second: ReadonlyArray<CanopyItem>,
  startDistance: number,
  gapBetween: (left: CanopyItem, right: CanopyItem) => number,
): number {
  let distance = startDistance;
  for (const left of first) {
    for (const right of second) {
      if (!isInSameBand(left, right)) {
        continue;
      }
      const gap = gapBetween(left, right);
      distance = Math.max(distance, left.x + left.width / 2 + gap - (right.x - right.width / 2));
    }
  }
  return distance;
}

export function isColliding(first: CanopyItem, second: CanopyItem, gap: number): boolean {
  const distance = (first.width + second.width) / 2 + gap - COLLISION_TOLERANCE;
  return Math.abs(first.x - second.x) < distance && isInSameBand(first, second);
}

export function isPerson(item: CanopyItem): item is PlacedPerson {
  return item.kind === ItemKind.PERSON;
}

export function moveItems(items: ReadonlyArray<CanopyItem>, deltaX: number, deltaY = 0): void {
  for (const item of items) {
    item.x += deltaX;
    item.y += deltaY;
  }
}

export function placedPerson(
  { id, level, role, x }: PersonPlace,
  changes: Partial<PlacedPerson> = {},
): PlacedPerson {
  const isMini = isMiniLevel(level);
  return {
    height: isMini ? miniCardSize.height : cardSize.height,
    id,
    kind: ItemKind.PERSON,
    level,
    ownerId: null,
    role,
    setting: CardSetting.LEAFY,
    side: CanopySide.ROOT,
    width: isMini ? miniCardSize.width : cardSize.width,
    x,
    y: levelTop(level),
    ...changes,
  };
}

export function isDirectRole(role: PersonRole): boolean {
  return isRootRole(role) || role === PersonRole.FATHER || role === PersonRole.MOTHER;
}

export function isFork({ part }: Limb): boolean {
  return part === LimbPart.FORK;
}

export function isGrouped({ setting }: PlacedPerson): boolean {
  return setting === CardSetting.GROUPED;
}

export function isRootRole(role: PersonRole): boolean {
  return role === PersonRole.ROOT;
}

function isInSameBand(first: CanopyItem, second: CanopyItem): boolean {
  const isLoose = isPerson(first) && isGrouped(first);
  const isOtherLoose = isPerson(second) && isGrouped(second);
  return (
    !isLoose &&
    !isOtherLoose &&
    first.y < second.y + second.height + ROW_CLEARANCE &&
    second.y < first.y + first.height + ROW_CLEARANCE
  );
}

export type PersonPlace = { id: string; level: number; role: PersonRole; x: number };

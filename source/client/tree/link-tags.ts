import type { LinkLevel } from '#source/client/family/link-level';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import type { ScenePart } from '#source/client/tree/scene-part';
import { groupedBy } from '#source/client/family/grouped';
import { weakestLevel, weakLevelBetween } from '#source/client/family/link-level';
import { scenePart } from '#source/client/tree/scene-part';

const PIXELS_ABOVE_CARD = 15;
const PIXELS_ABOVE_BUD = 25;

export function linkTags({
  buds,
  limbs,
  placedPeople,
}: CanopyLayout): ReadonlyArray<ScenePart<LinkTagLook>> {
  const limbLevels = groupedBy(
    limbs.flatMap(({ childId, parentId }) => {
      const level = weakLevelBetween(parentId, childId);
      return level == null ? [] : [{ childId, level }];
    }),
    ({ childId }) => childId,
  );
  const budsByOwner = groupedBy(buds, ({ ownerId }) => ownerId);
  return placedPeople.flatMap(({ id, x, y }) => {
    const level = weakestLevel((limbLevels.get(id) ?? []).map((limb) => limb.level));
    if (level == null) {
      return [];
    }
    const budAbove = budsByOwner.get(id)?.find((bud) => bud.y < y);
    const top = budAbove == null ? y - PIXELS_ABOVE_CARD : budAbove.y - PIXELS_ABOVE_BUD;
    return [scenePart(tagKey(id), [{ x, y: top }], { id, level, x, y: top })];
  });
}

export function tagKey(id: string): string {
  return `tag ${id}`;
}

export type LinkTagLook = { id: string; level: LinkLevel; x: number; y: number };

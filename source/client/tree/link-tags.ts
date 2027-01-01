import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { groupedBy } from '#source/client/family/grouped';
import { weakestLevel, weakLevelBetween } from '#source/client/family/link-level';
import { inRem } from '#source/client/page/text-scale';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { areaAttribute } from '#source/client/tree/world-area';

const PIXELS_ABOVE_CARD = 15;
const PIXELS_ABOVE_BUD = 25;

export function linkTagsHtml({ buds, limbs, placedPeople }: CanopyLayout): string {
  const limbLevels = groupedBy(
    limbs.flatMap(({ childId, parentId }) => {
      const level = weakLevelBetween(parentId, childId);
      return level == null ? [] : [{ childId, level }];
    }),
    ({ childId }) => childId,
  );
  const tags = placedPeople.flatMap(({ id, x, y }) => {
    const level = weakestLevel((limbLevels.get(id) ?? []).map((limb) => limb.level));
    if (level == null) {
      return [];
    }
    const budAbove = buds.find((bud) => bud.ownerId === id && bud.y < y);
    const top = budAbove == null ? y - PIXELS_ABOVE_CARD : budAbove.y - PIXELS_ABOVE_BUD;
    return [
      `<span aria-hidden="true" class="link-tag" data-level="${level}" data-link-tag="${id}" ${areaAttribute([{ x, y: top }])} style="left:${inRem(x)};top:${inRem(top)}">${confidenceTexts.levels[level]}</span>`,
    ];
  });
  return tags.join('');
}

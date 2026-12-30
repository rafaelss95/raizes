import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { isWeakLinkBetween, parentageLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

const PIXELS_ABOVE_CARD = 15;
const PIXELS_ABOVE_BUD = 45;

export function linkTagsHtml({ buds, limbs, placedPeople }: CanopyLayout): string {
  const weakChildren = new Set(
    limbs.flatMap(({ childId, parentId }) =>
      isWeakLinkBetween(parentId, childId) ? [childId] : [],
    ),
  );
  const tags = placedPeople.flatMap(({ id, x, y }) => {
    const level = weakChildren.has(id) ? parentageLevel(id) : null;
    if (level == null) {
      return [];
    }
    const hasBudAbove = buds.some((bud) => bud.ownerId === id && bud.y < y);
    const top = y - (hasBudAbove ? PIXELS_ABOVE_BUD : PIXELS_ABOVE_CARD);
    return [
      `<span aria-hidden="true" class="link-tag" data-level="${level}" data-link-tag="${id}" style="left:${x}px;top:${top}px">${confidenceTexts.levels[level]}</span>`,
    ];
  });
  return tags.join('');
}

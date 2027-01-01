import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { evidenceBarsHtml } from '#source/client/evidence/evidence-markup';
import { parentageStrength } from '#source/client/family/evidence-strength';
import { personOf } from '#source/client/family/family-store';
import { isWeakLinkBetween, LinkLevel } from '#source/client/family/link-level';
import { inRem } from '#source/client/page/text-scale';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

const PIXELS_ABOVE_CARD = 15;
const PIXELS_ABOVE_BUD = 25;

export function linkTagsHtml({ buds, limbs, placedPeople }: CanopyLayout): string {
  const weakChildren = new Set(
    limbs.flatMap(({ childId, parentId }) =>
      isWeakLinkBetween(parentId, childId) ? [childId] : [],
    ),
  );
  const tags = placedPeople.flatMap(({ id, x, y }) => {
    if (!weakChildren.has(id)) {
      return [];
    }
    const budAbove = buds.find((bud) => bud.ownerId === id && bud.y < y);
    const top = budAbove == null ? y - PIXELS_ABOVE_CARD : budAbove.y - PIXELS_ABOVE_BUD;
    const strength = parentageStrength(personOf(id));
    const evidence = strength == null ? '' : `data-evidence="${strength}" `;
    const bars = strength == null ? '' : evidenceBarsHtml(strength);
    return [
      `<span aria-hidden="true" class="link-tag" ${evidence}data-level="${LinkLevel.PROBABLE}" data-link-tag="${id}" style="left:${inRem(x)};top:${inRem(top)}">${confidenceTexts.levels[LinkLevel.PROBABLE]}${bars}</span>`,
    ];
  });
  return tags.join('');
}

import {
  SPRIG_BRANCH_PATH,
  SPRIG_LEAF_PATH,
  sprigLeaves,
} from '#source/client/design-system/sprig-shapes';

export function sprigHtml(drawing: string): string {
  const drawn = sprigLeaves
    .map((place) => `<path transform="${place}" d="${SPRIG_LEAF_PATH}"/>`)
    .join('');
  const half = `<path class="sprig-branch" d="${SPRIG_BRANCH_PATH}"/>${drawn}`;
  return `<svg aria-hidden="true" class="sprig" viewBox="-86 -26 172 68">${half}<g transform="scale(-1 1)">${half}</g><g class="sprig-drawing" transform="translate(0 -3) scale(1.7)">${drawing}</g></svg>`;
}

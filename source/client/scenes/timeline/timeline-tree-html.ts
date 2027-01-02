import type { Foliage, TimelineTree } from '#source/client/scenes/timeline/timeline-tree';
import { leafSprayHtml } from '#source/client/tree/leaf-spray';

const LEAF_SYMBOL =
  '<defs><g id="engraving-leaf"><path d="M0 0 C 3.500 -4.600 10 -5.200 16 0 C 10 5.200 3.500 4.600 0 0 Z"/><path d="M1 0 H 13.500" fill="none" stroke="var(--paper)" stroke-width=".7" opacity=".7"/></g></defs>';

export function timelineTreeHtml(tree: TimelineTree, ink: string): string {
  const { limbs, rootPaths, sprays, trunkPath } = tree;
  const limbRows = limbs.map(({ level, path }) => `<path data-level="${level}" d="${path}"/>`);
  const rootRows = rootPaths.map((path) => `<path d="${path}"/>`);
  const wood = [`<path d="${trunkPath}"/>`, limbRows, rootRows].flat().join('');
  return `${LEAF_SYMBOL}<g class="timeline-canopy"><g fill="${ink}" class="wood" data-part="wood">${wood}</g>${sprays.map((each) => foliageHtml(each)).join('')}</g>`;
}

function foliageHtml({ level, origin, spray }: Foliage): string {
  return `<g class="foliage" data-origin="${origin.x.toFixed(0)} ${origin.y.toFixed(0)}" data-level="${level}">${leafSprayHtml(spray)}</g>`;
}

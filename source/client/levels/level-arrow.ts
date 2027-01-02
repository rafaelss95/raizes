import '#source/client/design-system/move-rows.css';
import '#source/client/styles/level-changes.css';
import type { LevelMove } from '#source/client/family/level-moves';
import { iconHtml } from '#source/client/icons/icon';

export function levelArrowHtml(move: LevelMove): string {
  return `<span aria-hidden="true" class="move-arrow" data-move="${move}">${iconHtml(move)}</span>`;
}

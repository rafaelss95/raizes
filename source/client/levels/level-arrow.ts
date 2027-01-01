import '#source/client/styles/level-changes.css';
import { LevelMove } from '#source/client/family/level-moves';

const arrowPaths = {
  [LevelMove.DOWN]: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  [LevelMove.UP]: '<path d="M12 19V5M6 11l6-6 6 6"/>',
} satisfies Record<LevelMove, string>;

export function levelArrowHtml(move: LevelMove): string {
  return `<span aria-hidden="true" class="level-arrow" data-move="${move}"><svg fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" viewBox="0 0 24 24" width="16">${arrowPaths[move]}</svg></span>`;
}

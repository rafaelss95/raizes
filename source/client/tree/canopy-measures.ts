import { viewState, ViewId } from '#source/client/app/view-state';
import { isPhone } from '#source/client/page/dom';

export const cardSize = { height: 138, width: 86 };
const FIRST_MINI_LEVEL = 3;
export const itemGaps = { card: 12, couple: 6 };
export const miniCardSize = { height: 86, width: 45 };
const TALL_SCREEN_HEIGHT_IN_PIXELS = 900;

export function groundHeight(): number {
  return isLinesView() ? 44 : 84;
}

export function isLinesView(): boolean {
  return viewState.view === ViewId.LINES;
}

export function isMiniLevel(level: number): boolean {
  return isLinesView() && level >= FIRST_MINI_LEVEL;
}

export function levelGap(): number {
  return isLinesView() ? 58 : 72;
}

export function levelTop(level: number): number {
  const fullLevels = isLinesView() ? Math.min(level, FIRST_MINI_LEVEL - 1) : level;
  return (
    -fullLevels * (cardSize.height + levelGap()) -
    (level - fullLevels) * (miniCardSize.height + levelGap())
  );
}

export function openGenerationCount(): number {
  const isTallScreen = !isPhone() && innerHeight >= TALL_SCREEN_HEIGHT_IN_PIXELS;
  return isLinesView() || isTallScreen ? 4 : 3;
}

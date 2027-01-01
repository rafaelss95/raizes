import { viewState, ViewId } from '#source/client/app/view-state';
import { isPhone } from '#source/client/page/dom';
import { PersonRole } from '#source/client/tree/canopy-types';

export const cardSize = { height: 138, width: 86 };
const FIRST_MINI_LEVEL = 3;
export const itemGaps = { card: 24, couple: 0, miniCard: 16, miniCouple: 8 };
export const miniCardSize = { height: 86, width: 45 };
const TALL_SCREEN_HEIGHT_IN_PIXELS = 900;

export function avatarCenterY({ level, y }: AvatarPlace): number {
  return y + (isMiniLevel(level) ? 20 : 32);
}

export function signCenterY({ level, y }: AvatarPlace): number {
  return isLinesView() ? avatarCenterY({ level, y }) : y + 43;
}

export function avatarTop({ level, role, y }: FacePlace): number {
  if (isMiniLevel(level)) {
    return y + 1;
  }
  const isRoot = role === PersonRole.ROOT;
  return y + (isRoot ? 2 : 4);
}

export function budHeight(isMini: boolean): number {
  if (!isLinesView()) {
    return 26;
  }
  return isMini ? 24 : 28;
}

export function groundHeight(): number {
  return isLinesView() ? 44 : 84;
}

export function coupleDistance(level: number): number {
  return isMiniLevel(level)
    ? miniCardSize.width + itemGaps.miniCouple
    : cardSize.width + itemGaps.couple;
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

type AvatarPlace = { level: number; y: number };

type FacePlace = { level: number; role: PersonRole; y: number };

import type { Size } from '#source/client/controls/popup-placement';

const BUTTON_GAP_IN_PIXELS = 6;
const HALF = 0.5;
const MINIMUM_TIP_HEIGHT_IN_PIXELS = 80;
const SCREEN_EDGE_IN_PIXELS = 12;

export function helpTipPlacement({ button, screen, tip }: TipSpace): HelpTipPlacement {
  const spaceAbove = button.top - BUTTON_GAP_IN_PIXELS - SCREEN_EDGE_IN_PIXELS;
  const spaceBelow = screen.height - SCREEN_EDGE_IN_PIXELS - (button.bottom + BUTTON_GAP_IN_PIXELS);
  const left = Math.max(
    SCREEN_EDGE_IN_PIXELS,
    Math.min(button.left, screen.width - SCREEN_EDGE_IN_PIXELS - tip.width),
  );
  const isBelow = tip.height <= spaceBelow || (tip.height > spaceAbove && spaceBelow >= spaceAbove);
  const available = Math.max(MINIMUM_TIP_HEIGHT_IN_PIXELS, isBelow ? spaceBelow : spaceAbove);
  const isTooTall = tip.height > spaceBelow && tip.height > spaceAbove;
  const height = isTooTall ? Math.min(tip.height, available) : tip.height;
  const top = isBelow
    ? button.bottom + BUTTON_GAP_IN_PIXELS
    : button.top - BUTTON_GAP_IN_PIXELS - height;
  const lowestTop = screen.height - SCREEN_EDGE_IN_PIXELS - height;
  return {
    left: Math.round(left),
    maximumHeight: isTooTall ? available : null,
    top: Math.round(Math.max(SCREEN_EDGE_IN_PIXELS, Math.min(top, lowestTop))),
  };
}

export function iconTipPlacement({ button, screen, tip }: TipSpace): TipPlacement {
  const below = button.bottom + BUTTON_GAP_IN_PIXELS;
  const isBelow = below + tip.height <= screen.height - SCREEN_EDGE_IN_PIXELS;
  const top = isBelow ? below : button.top - BUTTON_GAP_IN_PIXELS - tip.height;
  const centered = button.left + (button.width - tip.width) * HALF;
  const rightmost = screen.width - SCREEN_EDGE_IN_PIXELS - tip.width;
  return {
    left: Math.round(Math.max(SCREEN_EDGE_IN_PIXELS, Math.min(centered, rightmost))),
    top: Math.round(Math.max(SCREEN_EDGE_IN_PIXELS, top)),
  };
}

export type HelpTipPlacement = TipPlacement & { maximumHeight: number | null };

export type TipPlacement = { left: number; top: number };

export type TipSpace = {
  button: { bottom: number; left: number; top: number; width: number };
  screen: Size;
  tip: Size;
};

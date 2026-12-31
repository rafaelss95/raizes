import type { ButtonPlace, PopupPlacement, Size } from '#source/client/controls/popup-placement';

const BUTTON_GAP_IN_PIXELS = 6;
const HALF = 0.5;
const MINIMUM_TOOLTIP_HEIGHT_IN_PIXELS = 80;
const SCREEN_EDGE_IN_PIXELS = 12;

export function helpTooltipPlacement({ button, screen, tooltip }: TooltipSpace): PopupPlacement {
  const spaceAbove = button.top - BUTTON_GAP_IN_PIXELS - SCREEN_EDGE_IN_PIXELS;
  const spaceBelow = screen.height - SCREEN_EDGE_IN_PIXELS - (button.bottom + BUTTON_GAP_IN_PIXELS);
  const left = Math.max(
    SCREEN_EDGE_IN_PIXELS,
    Math.min(button.left, screen.width - SCREEN_EDGE_IN_PIXELS - tooltip.width),
  );
  const isBelow =
    tooltip.height <= spaceBelow || (tooltip.height > spaceAbove && spaceBelow >= spaceAbove);
  const available = Math.max(MINIMUM_TOOLTIP_HEIGHT_IN_PIXELS, isBelow ? spaceBelow : spaceAbove);
  const isTooTall = tooltip.height > spaceBelow && tooltip.height > spaceAbove;
  const height = isTooTall ? Math.min(tooltip.height, available) : tooltip.height;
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

export function iconTooltipPlacement({ button, screen, tooltip }: TooltipSpace): TooltipPlacement {
  const below = button.bottom + BUTTON_GAP_IN_PIXELS;
  const isBelow = below + tooltip.height <= screen.height - SCREEN_EDGE_IN_PIXELS;
  const top = isBelow ? below : button.top - BUTTON_GAP_IN_PIXELS - tooltip.height;
  const centered = button.left + (button.width - tooltip.width) * HALF;
  const rightmost = screen.width - SCREEN_EDGE_IN_PIXELS - tooltip.width;
  return {
    left: Math.round(Math.max(SCREEN_EDGE_IN_PIXELS, Math.min(centered, rightmost))),
    top: Math.round(Math.max(SCREEN_EDGE_IN_PIXELS, top)),
  };
}

export function besideTooltipPlacement(space: TooltipSpace): TooltipPlacement {
  const { button, screen, tooltip } = space;
  const left = button.left + button.width + BUTTON_GAP_IN_PIXELS;
  if (left + tooltip.width > screen.width - SCREEN_EDGE_IN_PIXELS) {
    return iconTooltipPlacement(space);
  }
  const middle = (button.top + button.bottom - tooltip.height) * HALF;
  const lowest = screen.height - SCREEN_EDGE_IN_PIXELS - tooltip.height;
  return {
    left: Math.round(left),
    top: Math.round(Math.max(SCREEN_EDGE_IN_PIXELS, Math.min(middle, lowest))),
  };
}

export type TooltipPlacement = { left: number; top: number };

export type TooltipSpace = {
  button: ButtonPlace & Pick<Size, 'width'>;
  screen: Size;
  tooltip: Size;
};

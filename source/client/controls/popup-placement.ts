const BUTTON_GAP_IN_PIXELS = 4;
const HEIGHT_STEP_IN_PIXELS = 6;
const MINIMUM_LIST_HEIGHT_IN_PIXELS = 80;
const MINIMUM_POPUP_HEIGHT_IN_PIXELS = 120;
const SCREEN_EDGE_IN_PIXELS = 12;
const SEARCHABLE_WIDTH_IN_PIXELS = 420;
const SIDE_EDGE_IN_PIXELS = 8;
const SIDE_COUNT = 2;

export function floatingListHeight(popupHeight: number, otherContentHeight: number): number {
  return Math.max(
    MINIMUM_LIST_HEIGHT_IN_PIXELS,
    popupHeight - otherContentHeight - HEIGHT_STEP_IN_PIXELS,
  );
}

export function floatingPlacement(space: PopupSpace): PopupPlacement {
  const { button, popup, screen } = space;
  const { maximumHeight, top } = verticalPlacement(space);
  const rightmost = screen.width - popup.width - SIDE_EDGE_IN_PIXELS;
  return {
    left: Math.round(Math.min(Math.max(SIDE_EDGE_IN_PIXELS, button.left), rightmost)),
    maximumHeight,
    top: Math.round(Math.max(SIDE_EDGE_IN_PIXELS, top)),
  };
}

export function floatingWidth(
  buttonWidth: number,
  screenWidth: number,
  isSearchable: boolean,
): number {
  const available = screenWidth - SCREEN_EDGE_IN_PIXELS * SIDE_COUNT;
  return Math.round(
    isSearchable
      ? Math.max(buttonWidth, Math.min(SEARCHABLE_WIDTH_IN_PIXELS, available))
      : buttonWidth,
  );
}

export function maximumFloatingWidth(screenWidth: number): number {
  return screenWidth - SIDE_EDGE_IN_PIXELS * SIDE_COUNT;
}

function verticalPlacement({ button, popup, screen }: PopupSpace): VerticalPlacement {
  const spaceAbove = button.top - SCREEN_EDGE_IN_PIXELS;
  const spaceBelow = screen.height - button.bottom - SCREEN_EDGE_IN_PIXELS;
  if (popup.height <= spaceBelow || spaceBelow >= spaceAbove) {
    return {
      maximumHeight:
        popup.height > spaceBelow ? Math.max(MINIMUM_POPUP_HEIGHT_IN_PIXELS, spaceBelow) : null,
      top: button.bottom + BUTTON_GAP_IN_PIXELS,
    };
  }
  const available = Math.max(MINIMUM_POPUP_HEIGHT_IN_PIXELS, spaceAbove);
  return {
    maximumHeight: popup.height > available ? available : null,
    top: button.top - BUTTON_GAP_IN_PIXELS - Math.min(popup.height, available),
  };
}

export type ButtonPlace = { bottom: number; left: number; top: number };

export type PopupPlacement = { left: number; maximumHeight: number | null; top: number };

export type PopupSpace = { button: ButtonPlace; popup: Size; screen: Size };

export type Size = { height: number; width: number };

type VerticalPlacement = { maximumHeight: number | null; top: number };

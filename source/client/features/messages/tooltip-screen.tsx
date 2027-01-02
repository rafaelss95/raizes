import type { ReactNode } from 'react';
import { useStore } from '#source/client/app/use-store';
import { tooltipState } from '#source/client/controls/tooltip-state';
import { IconTooltip, TooltipSide } from '#source/client/design-system/icon-tooltip';

const PLACE_SELECTOR = '.place';

export function TooltipScreen(): ReactNode {
  const { button, isShown, text } = useStore(tooltipState);
  return button == null ? null : (
    <IconTooltip
      button={button}
      isShown={isShown}
      side={button.matches(PLACE_SELECTOR) ? TooltipSide.BESIDE : TooltipSide.BELOW}
    >
      {text}
    </IconTooltip>
  );
}

import type { ReactNode } from 'react';
import { Tooltip } from '@base-ui/react/tooltip';
import { useCallback, useState } from 'react';
import '#source/client/design-system/icon-tooltip.css';

const BUTTON_GAP_IN_PIXELS = 6;
const SCREEN_EDGE_IN_PIXELS = 12;

export enum TooltipSide {
  BELOW = 'bottom',
  BESIDE = 'right',
}

const avoidances = {
  [TooltipSide.BELOW]: { align: 'shift', fallbackAxisSide: 'none', side: 'flip' },
  [TooltipSide.BESIDE]: { align: 'shift', fallbackAxisSide: 'none', side: 'none' },
} as const satisfies Record<TooltipSide, object>;

export function IconTooltip(props: IconTooltipProps): ReactNode {
  const { button, children } = props;
  const { measure, side } = useFreeSide(button, children, props.side);
  return (
    <Tooltip.Root
      onOpenChange={(_isOpen, details) => {
        details.cancel();
        details.allowPropagation();
      }}
      open={props.isShown}
    >
      <Tooltip.Portal container={button.closest('dialog') ?? document.body}>
        <Tooltip.Positioner
          anchor={button}
          className="icon-tooltip-place"
          collisionAvoidance={avoidances[side]}
          collisionPadding={SCREEN_EDGE_IN_PIXELS}
          positionMethod="fixed"
          side={side}
          sideOffset={BUTTON_GAP_IN_PIXELS}
        >
          <Tooltip.Popup
            className="icon-tooltip"
            data-part="icon-tooltip"
            ref={measure}
            role="tooltip"
          >
            {children}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function useFreeSide(button: HTMLElement, text: string, wantedSide: TooltipSide): FreeSide {
  const [isCrowded, setIsCrowded] = useState(false);
  const measure = useCallback(
    (tooltip: HTMLElement | null): void => {
      if (tooltip != null && text.length > 0) {
        const right = button.getBoundingClientRect().right + tooltip.offsetWidth;
        setIsCrowded(right + BUTTON_GAP_IN_PIXELS + SCREEN_EDGE_IN_PIXELS > innerWidth);
      }
    },
    [button, text],
  );
  return { measure, side: isCrowded ? TooltipSide.BELOW : wantedSide };
}

type FreeSide = { measure: (tooltip: HTMLElement | null) => void; side: TooltipSide };

type IconTooltipProps = {
  button: HTMLElement;
  children: string;
  isShown: boolean;
  side: TooltipSide;
};

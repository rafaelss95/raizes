import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { div as Moving } from 'motion/react-m';
import { useEffect, useEffectEvent, useRef } from 'react';
import { IconButton } from '#source/client/design-system/button';
import { smoothEasing } from '#source/client/design-system/easing';
import { CloseIcon } from '#source/client/design-system/icon';
import { noop } from '#source/client/design-system/noop';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { WindowBody, WindowPlace } from '#source/client/design-system/window-body';
import '#source/client/design-system/drop-panel.css';

const ESCAPE_REASON = 'escape-key';
const drop = { duration: 0.24, ease: smoothEasing } as const;
const shown = { opacity: 1, transform: 'translateY(0rem) scale(1)' };
const start = { opacity: 0, transform: 'translateY(-0.5rem) scale(0.98)' };

export function DropPanel(props: DropPanelProps): ReactNode {
  const place = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(props.onClose);
  const { isOpen } = props;
  useEffect(() => {
    if (!isOpen) {
      return noop;
    }
    const closeFromOutside = ({ target }: Event): void => {
      if (target instanceof Node && place.current?.contains(target) === false) {
        close();
      }
    };
    document.addEventListener('pointerdown', closeFromOutside);
    return (): void => document.removeEventListener('pointerdown', closeFromOutside);
  }, [isOpen]);
  return (
    <div className="drop-place" ref={place}>
      {props.button}
      <Dialog.Root
        disablePointerDismissal
        modal={false}
        onOpenChange={(_isOpen, { event, reason }) => {
          if (reason !== ESCAPE_REASON || !event.defaultPrevented) {
            props.onClose();
          }
        }}
        open={isOpen}
      >
        {isOpen ? (
          <WindowPlace>
            <Panel panel={props} />
          </WindowPlace>
        ) : null}
      </Dialog.Root>
    </div>
  );
}

function Panel({ panel }: PanelProps): ReactNode {
  const popup = useRef<HTMLDivElement>(null);
  const isStill = useMotionReduced();
  return (
    <Dialog.Popup
      className="drop-panel family-window"
      data-element={`${panel.name}-panel`}
      data-scroll-area=""
      initialFocus={popup}
      ref={popup}
      render={<Moving animate={shown} initial={isStill ? false : start} transition={drop} />}
    >
      <div className="window-head">
        <Dialog.Title className="window-title">{panel.title}</Dialog.Title>
        {panel.aside}
        <IconButton
          icon={CloseIcon}
          label={panel.closeLabel}
          onPress={() => panel.onClose()}
          part="close"
        />
      </div>
      <WindowBody value="">{panel.children}</WindowBody>
      {panel.foot == null ? null : <div className="drop-panel-foot">{panel.foot}</div>}
    </Dialog.Popup>
  );
}

type DropPanelProps = {
  aside?: ReactNode;
  button: ReactNode;
  children: ReactNode;
  closeLabel: string;
  foot?: ReactNode;
  isOpen: boolean;
  name: string;
  onClose: () => void;
  title: string;
};

type PanelProps = { panel: DropPanelProps };

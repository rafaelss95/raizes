import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { useRef } from 'react';
import { CompareButton, CompareShape } from '#source/client/design-system/compare-button';
import { gentleEasing } from '#source/client/design-system/easing';
import { useEscapeKey } from '#source/client/design-system/use-escape-key';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import '#source/client/design-system/compare-table.css';

export enum CompareView {
  PICTURE = 'picture',
  TEXT = 'text',
}

const hidden = { opacity: 0 };
const shown = { opacity: 1 };
const entering = { duration: 0.24, ease: gentleEasing } as const;

export function CompareWindow(props: CompareWindowProps): ReactNode {
  const { name, onClose } = useWindowFrame();
  const isPresent = useIsPresent();
  const isStill = useMotionReduced();
  const popup = useRef<HTMLDivElement>(null);
  useEscapeKey(isPresent, () => {
    props.onEscape();
    return true;
  });
  return (
    <Dialog.Root
      disablePointerDismissal
      modal="trap-focus"
      onOpenChange={(_isOpen, change) => change.cancel()}
      open={isPresent}
    >
      <WindowPlace>
        <Dialog.Popup
          aria-modal="true"
          className="compare modal-window"
          data-element={`${name}-modal`}
          data-screen
          data-view={props.view}
          initialFocus={popup}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
          onKeyDown={(event) => event.stopPropagation()}
          ref={popup}
          render={
            <Moving animate={shown} initial={isStill ? false : hidden} transition={entering} />
          }
        >
          <div className="compare-head">
            <Dialog.Title className="compare-title">{props.title}</Dialog.Title>
            <CompareButton
              label={props.closeLabel}
              onPress={onClose}
              part="close"
              shape={CompareShape.CLOSE}
            />
          </div>
          {props.children}
        </Dialog.Popup>
      </WindowPlace>
    </Dialog.Root>
  );
}

type CompareWindowProps = {
  children: ReactNode;
  closeLabel: string;
  onEscape: () => void;
  title: string;
  view: CompareView;
};

import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { SceneIconButton, SceneIconButtonLook } from '#source/client/design-system/scene-button';
import { SceneShape } from '#source/client/design-system/scene-icon';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import '#source/client/design-system/reader-window.css';

export enum ReaderLook {
  FINISHED = 'document finished',
  LOCKED = 'document locked',
  READING = 'document',
}

const hiddenLayer = { opacity: 0 };
const leaving = { opacity: 0, transition: { duration: 0.24, ease: 'easeIn' } } as const;
const shownLayer = { opacity: 1 };
const entering = { duration: 0.32, ease: 'easeOut' } as const;

export function ReaderLayer(props: ReaderLayerProps): ReactNode {
  const { onLeave } = props;
  const { onClose } = useWindowFrame();
  const isPresent = useIsPresent();
  const isStill = useMotionReduced();
  useEffect(() => {
    if (!isPresent) {
      onLeave();
    }
  }, [isPresent, onLeave]);
  return (
    <Moving
      animate={shownLayer}
      className={props.look}
      data-part="reader"
      data-picture={props.picture}
      exit={isStill ? shownLayer : leaving}
      initial={isStill ? false : hiddenLayer}
      transition={entering}
    >
      {props.children}
      <SceneIconButton
        label={props.closeLabel}
        look={SceneIconButtonLook.ROUND}
        onPress={onClose}
        part="close"
        shape={SceneShape.CLOSE}
      />
    </Moving>
  );
}

export function ReaderWindow({ children, isCovered, openingKey }: ReaderWindowProps): ReactNode {
  const { name, onClose } = useWindowFrame();
  const isPresent = useIsPresent();
  const popup = useRef<HTMLDivElement>(null);
  const shownKey = useRef(openingKey);
  useLayoutEffect(() => {
    if (shownKey.current !== openingKey) {
      popup.current?.focus({ preventScroll: true });
    }
    shownKey.current = openingKey;
  }, [openingKey]);
  useEffect(() => {
    const closeByEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !event.defaultPrevented && isPresent && !isCovered()) {
        event.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', closeByEscape, true);
    return (): void => document.removeEventListener('keydown', closeByEscape, true);
  }, [isCovered, isPresent, onClose]);
  return (
    <Dialog.Root
      disablePointerDismissal
      modal={false}
      onOpenChange={(_isOpen, details) => {
        details.cancel();
        details.allowPropagation();
      }}
      open={isPresent}
    >
      <WindowPlace>
        <Dialog.Popup
          aria-modal="true"
          className="reader-window"
          data-element={name}
          initialFocus={popup}
          ref={popup}
        >
          {children}
        </Dialog.Popup>
      </WindowPlace>
    </Dialog.Root>
  );
}

type ReaderLayerProps = {
  children: ReactNode;
  closeLabel: string;
  look: ReaderLook;
  onLeave: () => void;
  picture: string;
};

type ReaderWindowProps = { children: ReactNode; isCovered: () => boolean; openingKey: number };

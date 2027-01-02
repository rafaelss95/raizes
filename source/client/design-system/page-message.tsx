import type { ReactNode } from 'react';
import { div as Moving, output as MovingStatus } from 'motion/react-m';
import { Pressable } from '#source/client/design-system/button';
import { gentleEasing } from '#source/client/design-system/easing';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/page-message.css';

const away = { opacity: 0, transform: 'translate(-50%, 0.5rem)' } as const;
const here = { opacity: 1, transform: 'translate(-50%, 0rem)' } as const;
const shift = { duration: 0.22, ease: gentleEasing } as const;
const stillMove = { duration: 0 } as const;
const toastAway = { opacity: 0, transform: 'translate(-50%, 0.625rem)' } as const;
const toastShift = { duration: 0.24, ease: gentleEasing } as const;
export const PageMessage = { Hint, Notice, Toast } as const;

function Hint({ children, isShown }: MessageProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MotionScope>
      <Moving
        animate={isShown ? here : away}
        className="page-message"
        data-kind="hint"
        data-part="hint"
        data-shown={isShown ? '' : undefined}
        initial={away}
        transition={isStill ? stillMove : shift}
      >
        {children}
      </Moving>
    </MotionScope>
  );
}

function Notice({ children, isShown, onUndo, undoText }: NoticeProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MotionScope>
      <MovingStatus
        animate={isShown ? here : away}
        className="page-message"
        data-kind="notice"
        data-part="notice"
        data-shown={isShown ? '' : undefined}
        initial={away}
        transition={isStill ? stillMove : shift}
      >
        <span>{children}</span>
        {onUndo == null ? null : (
          <Pressable className="undo-button" onPress={onUndo} part="notice-undo">
            {undoText}
          </Pressable>
        )}
      </MovingStatus>
    </MotionScope>
  );
}

function Toast({ children, isShown, onPress }: ToastProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MotionScope>
      <MovingStatus
        animate={isShown ? here : toastAway}
        className="page-message"
        data-kind="toast"
        data-part="toast"
        data-shown={isShown ? '' : undefined}
        initial={toastAway}
        onClick={onPress}
        transition={isStill ? stillMove : toastShift}
      >
        {children}
      </MovingStatus>
    </MotionScope>
  );
}

type MessageProps = { children: string; isShown: boolean };

type NoticeActions = { onUndo: PressAction | null; undoText: string };

type NoticeProps = MessageProps & NoticeActions;

type PressAction = () => void;

type ToastActions = { onPress: PressAction };

type ToastProps = MessageProps & ToastActions;

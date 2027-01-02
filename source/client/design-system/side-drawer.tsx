import type { ReactNode, Ref } from 'react';
import { dialog as MovingDialog } from 'motion/react-m';
import { useId } from 'react';
import { IconPressable } from '#source/client/design-system/button';
import { smoothEasing } from '#source/client/design-system/easing';
import { CloseIcon } from '#source/client/design-system/icon';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReduced, useSmallScreen } from '#source/client/design-system/use-screen';
import '#source/client/design-system/side-drawer.css';

const below = { transform: 'translate(0%, 105%)' } as const;
const beside = { transform: 'translate(-105%, 0%)' } as const;
const inPlace = { transform: 'translate(0%, 0%)' } as const;
const sideShift = { duration: 0.3, ease: smoothEasing } as const;
const stillMove = { duration: 0 } as const;
const upShift = { duration: 0.28, ease: smoothEasing } as const;
export const SideDrawer = { Field, Root } as const;

function Field({ children }: FieldProps): ReactNode {
  const id = useId();
  return (
    <div className="drawer-field">{children({ id: `${id}-button`, labelId: `${id}-label` })}</div>
  );
}

function Head({ head }: HeadContent): ReactNode {
  return (
    <div className="filters-head">
      <Words className="filters-title" tag={WordsTag.NAME}>
        {head.label}
      </Words>
      <button
        className="button filters-reset"
        data-part="filters-reset"
        data-shown={head.isResetShown ? '' : undefined}
        onClick={() => head.onReset()}
        type="button"
      >
        {head.resetText}
      </button>
      <IconPressable
        className="button button-icon filters-close window-close"
        label={head.closeText}
        onPress={() => head.onClose()}
        part="filters-close"
        ref={head.closeRef}
      >
        <CloseIcon />
      </IconPressable>
    </div>
  );
}

function Root({ children, head, isOpen }: RootProps): ReactNode {
  const isSmall = useSmallScreen();
  const isStill = useMotionReduced();
  const away = isSmall ? below : beside;
  const shift = isSmall ? upShift : sideShift;
  return (
    <MotionScope>
      <MovingDialog
        animate={isOpen ? inPlace : away}
        aria-label={head.label}
        aria-modal="false"
        className="filters-drawer"
        data-element="filters-drawer"
        data-open={isOpen ? '' : undefined}
        data-part="filters-drawer"
        id="filters-drawer"
        initial={away}
        open
        transition={isStill ? stillMove : shift}
      >
        <Head head={head} />
        <div className="controls">{children}</div>
      </MovingDialog>
    </MotionScope>
  );
}

type FieldNames = { id: string; labelId: string };

type FieldProps = { children: (names: FieldNames) => ReactNode };

type HeadActions = { closeRef: Ref<HTMLButtonElement>; onClose: () => void; onReset: () => void };

type HeadContent = { head: HeadProps };

type HeadProps = HeadActions & HeadTexts;

type HeadTexts = { closeText: string; isResetShown: boolean; label: string; resetText: string };

type RootContent = { children: ReactNode; isOpen: boolean };

type RootProps = HeadContent & RootContent;

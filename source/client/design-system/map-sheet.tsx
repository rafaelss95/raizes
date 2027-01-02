import type { ReactNode } from 'react';
import { AnimatePresence, useIsPresent } from 'motion/react';
import { dialog as MovingDialog } from 'motion/react-m';
import { useEffect, useId, useRef } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { smoothEasing } from '#source/client/design-system/easing';
import { BackIcon, CloseIcon } from '#source/client/design-system/icon';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReduced, useSmallScreen } from '#source/client/design-system/use-screen';

const AWAY_DOWN = 'translate(0%, 105%)';
const AWAY_RIGHT = 'translate(105%, 0%)';
const PLACED = 'translate(0%, 0%)';
const sliding = { duration: 0.32, ease: smoothEasing } as const;
const still = { duration: 0 } as const;

export function MapSheetPlace({ children }: MapSheetPlaceProps): ReactNode {
  return <AnimatePresence initial={false}>{children}</AnimatePresence>;
}

export function MapSheet(props: MapSheetProps): ReactNode {
  const { children, detail, focusCount, title } = props;
  const list = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const away = { transform: useSmallScreen() ? AWAY_DOWN : AWAY_RIGHT };
  const isPresent = useIsPresent();
  const isStill = useMotionReduced();
  useEffect(() => {
    if (focusCount > 0 && list.current != null) {
      list.current.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    }
  }, [focusCount]);
  return (
    <MovingDialog
      animate={{ transform: PLACED }}
      aria-labelledby={titleId}
      className="map-sheet"
      data-open={isPresent ? '' : undefined}
      exit={away}
      initial={away}
      open
      transition={isStill ? still : sliding}
    >
      <div className="map-sheet-head">
        {props.back == null ? null : (
          <SheetButton action={props.back} icon={<BackIcon size={18} />} />
        )}
        <div className="map-sheet-names">
          <h2 className="map-sheet-title" id={titleId} ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <Words className="map-sheet-detail" tag={WordsTag.PARAGRAPH}>
            {detail}
          </Words>
        </div>
        {props.extra == null ? null : (
          <Pressable className="map-see-person" onPress={() => props.extra?.onPress()}>
            {props.extra.label}
          </Pressable>
        )}
        <SheetButton action={props.close} icon={<CloseIcon />} />
      </div>
      <div className="map-sheet-list" data-part="map-sheet-list" ref={list}>
        {children}
      </div>
    </MovingDialog>
  );
}

function SheetButton({ action, icon }: SheetButtonProps): ReactNode {
  return (
    <button
      aria-label={action.label}
      className="map-sheet-button"
      data-label={action.label}
      onClick={() => action.onPress()}
      type="button"
    >
      {icon}
    </button>
  );
}

type MapSheetPlaceProps = { children: ReactNode };

type MapSheetProps = {
  back: SheetAction | null;
  children: ReactNode;
  close: SheetAction;
  detail: string;
  extra: SheetAction | null;
  focusCount: number;
  title: string;
};

type SheetAction = { label: string; onPress: () => void };

type SheetButtonProps = { action: SheetAction; icon: ReactNode };

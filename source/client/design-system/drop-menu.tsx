import type { ReactNode, Ref, RefObject } from 'react';
import { div as Moving } from 'motion/react-m';
import { useEffect, useId, useRef } from 'react';
import type { MenuIconName } from '#source/client/design-system/menu-icon-paths';
import { gentleEasing } from '#source/client/design-system/easing';
import { ForwardIcon } from '#source/client/design-system/icon';
import {
  filledMenuIcons,
  menuIconCircles,
  menuIconPaths,
} from '#source/client/design-system/menu-icon-paths';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { useStartOfList } from '#source/client/design-system/window-body';
import '#source/client/design-system/spoken-text.css';

const ICON_WEIGHT = 1.8;
const closed = { opacity: 0, transform: 'translateY(-0.375rem) scale(0.98)' } as const;
const open = { opacity: 1, transform: 'translateY(0rem) scale(1)' } as const;
const shift = { duration: 0.18, ease: gentleEasing } as const;
const stillMove = { duration: 0 } as const;
export const DropMenu = { Count, Forward, Group, Item, Root, Today } as const;

function Count(props: CountProps): ReactNode {
  return (
    <span className="menu-count" data-part="menu-count">
      <span aria-hidden="true">{props.children}</span>
      <span className="spoken-text">{props.label}</span>
    </span>
  );
}

function Forward(): ReactNode {
  return <ForwardIcon size={16} weight={ICON_WEIGHT} />;
}

function Group(props: GroupProps): ReactNode {
  return (
    <fieldset aria-label={props.label} className="menu-group" data-part={props.part}>
      {props.children}
    </fieldset>
  );
}

function Item(props: ItemProps): ReactNode {
  const { icon } = props;
  return (
    <button
      aria-haspopup={props.hasPage === true ? 'true' : undefined}
      aria-label={props.label}
      className={props.isBack === true ? 'menu-back menu-item' : 'menu-item'}
      data-family-only={props.isFamilyOnly === true ? '' : undefined}
      data-opens={props.opens}
      data-part={props.part}
      onClick={props.onPress}
      ref={props.ref}
      type="button"
    >
      <MenuIcon name={icon} />
      <span className="menu-label">{props.text}</span>
      {props.children}
    </button>
  );
}

function MenuIcon({ name }: MenuIconProps): ReactNode {
  const circle = menuIconCircles.get(name);
  return (
    <svg
      aria-hidden="true"
      className="menu-item-icon"
      fill="none"
      height="19"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={ICON_WEIGHT}
      viewBox="0 0 24 24"
      width="19"
    >
      {circle == null ? null : <circle cx={circle.x} cy={circle.y} r={circle.radius} />}
      <path d={menuIconPaths[name]} fill={filledMenuIcons.has(name) ? 'currentColor' : undefined} />
    </svg>
  );
}

function Root(props: RootProps): ReactNode {
  const { isOpen, pageKey } = props;
  const isStill = useMotionReduced();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  useStartOfList(list, pageKey);
  useClosing(props, [button, list]);
  return (
    <>
      <MenuButton isOpen={isOpen} listId={listId} ref={button} root={props} />
      <MotionScope>
        <Moving
          animate={isOpen ? open : closed}
          className="menu-list"
          data-open={isOpen ? '' : undefined}
          data-part="menu-list"
          id={listId}
          initial={false}
          key="list"
          ref={list}
          transition={isStill ? stillMove : shift}
        >
          {props.children}
        </Moving>
      </MotionScope>
    </>
  );
}

function MenuButton({ isOpen, listId, ref, root }: MenuButtonProps): ReactNode {
  return (
    <button
      aria-controls={listId}
      aria-expanded={isOpen}
      aria-label={root.label}
      className="button icon-button menu-button"
      data-element="menu-button"
      data-label={root.label}
      data-news={root.hasNews ? '' : undefined}
      onClick={() => root.onToggle()}
      ref={ref}
      type="button"
    >
      <svg
        aria-hidden="true"
        fill="none"
        height="19"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={ICON_WEIGHT}
        viewBox="0 0 24 24"
        width="19"
      >
        <path className="menu-line" d="M4 7h16" />
        <path className="menu-line" d="M4 12h16" />
        <path className="menu-line" d="M4 17h16" />
      </svg>
    </button>
  );
}

function Today(props: TodayProps): ReactNode {
  return (
    <span className="menu-today" data-part="menu-today">
      {props.children}
    </span>
  );
}

function useClosing({ isOpen, onClose, onEscape }: RootProps, parts: MenuElements): void {
  const elements = useRef(parts);
  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    const closeOutside = ({ target }: PointerEvent): void => {
      const isInside = elements.current.some(
        ({ current }) => target instanceof Node && current?.contains(target) === true,
      );
      if (!isInside) {
        onClose();
      }
    };
    const closeWithKey = ({ key }: KeyboardEvent): void => {
      if (key === 'Escape') {
        onEscape();
      }
    };
    if (isOpen) {
      document.addEventListener('pointerdown', closeOutside, { signal });
      document.addEventListener('keydown', closeWithKey, { signal });
    }
    return (): void => listening.abort();
  }, [isOpen, onClose, onEscape]);
}

type CountProps = { children: string; label: string };

type GroupProps = { children: ReactNode; label?: string | undefined; part?: string | undefined };

type ItemLook = {
  children?: ReactNode;
  hasPage?: boolean | undefined;
  icon: MenuIconName;
  isBack?: boolean | undefined;
  isFamilyOnly?: boolean | undefined;
  label?: string | undefined;
  text: string;
};

type ItemPress = {
  onPress: () => void;
  opens?: string | undefined;
  part?: string | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
};

type ItemProps = ItemLook & ItemPress;

type MenuButtonProps = {
  isOpen: boolean;
  listId: string;
  ref: Ref<HTMLButtonElement>;
  root: RootProps;
};

type MenuElements = ReadonlyArray<RefObject<HTMLElement | null>>;

type MenuIconProps = { name: MenuIconName };

type RootActions = { onClose: () => void; onEscape: () => void; onToggle: () => void };

type RootLook = {
  children: ReactNode;
  hasNews: boolean;
  isOpen: boolean;
  label: string;
  pageKey: string;
};

type RootProps = RootActions & RootLook;

type TodayProps = { children: string };

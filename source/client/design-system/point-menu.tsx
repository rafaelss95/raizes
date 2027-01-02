import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { div as Moving } from 'motion/react-m';
import { useEffect, useMemo, useState } from 'react';
import type { ActionIconName } from '#source/client/design-system/action-icon';
import type { ScreenPoint } from '#source/client/design-system/point-menu-place';
import { ActionIcon } from '#source/client/design-system/action-icon';
import { useMenuMovement } from '#source/client/design-system/menu-movement';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { pointMenuPlace } from '#source/client/design-system/point-menu-place';
import '#source/client/design-system/point-menu.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

const closingKeys = new Set(['Escape', 'Tab']);

function PointMenuRoot(props: PointMenuProps): ReactNode {
  const { isOpen, onClose, point } = props;
  useClosingKeys(isOpen, onClose);
  return (
    <Menu.Root
      highlightItemOnHover={false}
      onOpenChange={(isNowOpen, { reason }) => {
        if (!isNowOpen && reason !== 'focus-out') {
          onClose();
        }
      }}
      open={isOpen}
    >
      <MotionScope>
        {isOpen ? (
          <Menu.Portal keepMounted>
            <Menu.Backdrop className="point-menu-backdrop" />
            <PlacedMenu detail={props.detail} point={point} title={props.title}>
              {props.children}
            </PlacedMenu>
          </Menu.Portal>
        ) : null}
      </MotionScope>
    </Menu.Root>
  );
}

function MenuBody(props: MenuText): ReactNode {
  return (
    <>
      <header className="point-menu-head">
        <Words className="point-menu-title" tag={WordsTag.NAME}>
          {props.title}
        </Words>
        <span className="point-menu-detail">{props.detail}</span>
      </header>
      {props.children}
    </>
  );
}

function PlacedMenu(props: PlacedMenuProps): ReactNode {
  const { point } = props;
  const [area, setArea] = useState<ScreenArea>({ height: 0, width: 0 });
  const { animate, exit, initial } = useMenuMovement(
    pointMenuPlace(point, area, screenArea()).origin,
  );
  const anchor = useMemo(
    () => ({ getBoundingClientRect: (): DOMRect => new DOMRect(point.x, point.y, 0, 0) }),
    [point.x, point.y],
  );
  return (
    <Menu.Positioner
      align="start"
      alignOffset={({ positioner }) =>
        pointMenuPlace(point, positioner, screenArea()).left - point.x
      }
      anchor={anchor}
      className="point-menu-place"
      collisionAvoidance={{ align: 'none', side: 'none' }}
      onKeyDown={(event) => event.stopPropagation()}
      positionMethod="fixed"
      side="bottom"
      sideOffset={({ positioner }) => pointMenuPlace(point, positioner, screenArea()).top - point.y}
    >
      <Menu.Popup
        aria-label={props.title}
        className="point-menu"
        data-scroll-area
        finalFocus={false}
        key={`${point.x} ${point.y}`}
        ref={(element) => {
          if (element != null) {
            setArea({ height: element.offsetHeight, width: element.offsetWidth });
          }
        }}
        render={<Moving animate={animate} exit={exit} initial={initial} />}
      >
        <MenuBody detail={props.detail} title={props.title}>
          {props.children}
        </MenuBody>
      </Menu.Popup>
    </Menu.Positioner>
  );
}

function PointMenuAction(props: PointMenuActionProps): ReactNode {
  return (
    <Menu.Item className="point-menu-action" onClick={props.onClick}>
      <ActionIcon name={props.icon} />
      <span className="point-menu-label">{props.children}</span>
    </Menu.Item>
  );
}

function screenArea(): ScreenArea {
  return { height: innerHeight, width: innerWidth };
}

function useClosingKeys(isOpen: boolean, onClose: () => void): void {
  useEffect(() => {
    const closeWithKey = (event: KeyboardEvent): void => {
      if (closingKeys.has(event.key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    if (isOpen) {
      addEventListener('keydown', closeWithKey, true);
    }
    return (): void => removeEventListener('keydown', closeWithKey, true);
  }, [isOpen, onClose]);
}

export const PointMenu = { Action: PointMenuAction, Root: PointMenuRoot } as const;

type MenuOpening = { isOpen: boolean; onClose: () => void };

type MenuPlace = { point: ScreenPoint };

type MenuText = { children: ReactNode; detail: string; title: string };

type PlacedMenuProps = MenuPlace & MenuText;

type PointMenuActionProps = { children: ReactNode; icon: ActionIconName; onClick: () => void };

type PointMenuProps = MenuOpening & PlacedMenuProps;

type ScreenArea = { height: number; width: number };

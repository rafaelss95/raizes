import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { lookClasses, ButtonLook } from '#source/client/design-system/button';
import '#source/client/design-system/side-sheet.css';

export enum SheetButtonPlace {
  CORNER = 'corner',
  EDGE = 'edge',
}

const placeClasses = {
  [SheetButtonPlace.CORNER]: 'button side-sheet-button',
  [SheetButtonPlace.EDGE]: 'button side-sheet-button side-sheet-button-marked',
} satisfies Record<SheetButtonPlace, string>;

function SheetActions(props: SheetPartProps): ReactNode {
  return <div className="button-row side-sheet-actions">{props.children}</div>;
}

function SheetBody(props: SheetPartProps): ReactNode {
  return (
    <div className="side-sheet-body" data-part="sheet-body">
      {props.children}
    </div>
  );
}

function SheetButton(props: SheetButtonProps): ReactNode {
  return (
    <button
      aria-label={props.label}
      className={placeClasses[props.place ?? SheetButtonPlace.CORNER]}
      data-label={props.label}
      data-part={props.part}
      onClick={props.onPress}
      type="button"
    >
      <props.icon />
      {props.children}
    </button>
  );
}

function SheetHead(props: SheetHeadProps): ReactNode {
  return (
    <div className="side-sheet-head">
      {props.face}
      <div className="side-sheet-title">{props.children}</div>
      {props.buttons}
    </div>
  );
}

function SheetMenuButton(props: SheetMenuButtonProps): ReactNode {
  return (
    <button
      aria-haspopup="menu"
      className={lookClasses[ButtonLook.PLAIN]}
      data-part={props.part}
      onClick={({ currentTarget }) => {
        const { left, top } = currentTarget.getBoundingClientRect();
        props.onOpen({ x: left, y: top });
      }}
      type="button"
    >
      {props.children}
    </button>
  );
}

function SheetName(props: SheetNameProps): ReactNode {
  return (
    <div className="side-sheet-name">
      {props.mark}
      <span>{props.children}</span>
    </div>
  );
}

function SheetRole(props: SheetRoleProps): ReactNode {
  return (
    <div className="side-sheet-role" data-part={props.part}>
      {props.children}
    </div>
  );
}

export const SideSheet = {
  Actions: SheetActions,
  Body: SheetBody,
  Button: SheetButton,
  Head: SheetHead,
  MenuButton: SheetMenuButton,
  Name: SheetName,
  Role: SheetRole,
} as const;

type ButtonPlace = { place?: SheetButtonPlace | undefined };

type SheetButtonContent = {
  children?: ReactNode;
  icon: IconComponent;
  label: string;
  onPress: () => void;
  part: string;
};

type SheetButtonProps = ButtonPlace & SheetButtonContent;

type SheetHeadProps = { buttons: ReactNode; children: ReactNode; face: ReactNode };

type SheetMenuButtonProps = {
  children: ReactNode;
  onOpen: (corner: SheetPoint) => void;
  part: string;
};

type SheetNameProps = { children: string; mark: ReactNode };

type SheetPartProps = { children: ReactNode };

type SheetPoint = { x: number; y: number };

type SheetRoleProps = { children: ReactNode; part?: string };

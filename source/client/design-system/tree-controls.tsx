import type { ReactNode } from 'react';

const ICON_SIZE_IN_PIXELS = 17;
const LEGEND_PLACE = 'legend-place';
const AIM_WEIGHT = 1.8;
export const TreeControls = { FullScreen, Legend, Limbs, Root, Tool } as const;

export enum FullScreenPlace {
  READING = 'reading',
  TREE = 'tree',
}

export enum TreeTool {
  AIM = 'focus-root-button',
  CLOSER = 'zoom-in',
  FIT = 'fit-button',
  FURTHER = 'zoom-out',
}

const placeLooks = {
  [FullScreenPlace.READING]: {
    className: 'button button-icon reading-full-screen',
    element: 'reading-full-screen',
  },
  [FullScreenPlace.TREE]: { className: 'button button-icon', element: 'tree-full-screen' },
} satisfies Record<FullScreenPlace, FullScreenLook>;
const toolLooks = {
  [TreeTool.AIM]: { className: 'button button-icon', drawing: <AimIcon /> },
  [TreeTool.CLOSER]: { className: 'button button-icon zoom-in', drawing: null },
  [TreeTool.FIT]: {
    className: 'button button-icon',
    drawing: <LineIcon path="M3 5v14M21 5v14M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3" />,
  },
  [TreeTool.FURTHER]: { className: 'button button-icon zoom-out', drawing: null },
} satisfies Record<TreeTool, ToolLook>;

function AimIcon(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      height={ICON_SIZE_IN_PIXELS}
      viewBox="0 0 24 24"
      width={ICON_SIZE_IN_PIXELS}
    >
      <circle cx="12" cy="12" fill="none" r="6.5" stroke="currentColor" strokeWidth={AIM_WEIGHT} />
      <circle cx="12" cy="12" fill="currentColor" r="1.8" />
      <path
        d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth={AIM_WEIGHT}
      />
    </svg>
  );
}

function FullScreen(props: FullScreenProps): ReactNode {
  const { className, element } = placeLooks[props.place];
  return (
    <button
      aria-label={props.label}
      aria-pressed={props.isPressed}
      className={className}
      data-element={element}
      data-full-screen
      data-label={props.label}
      onClick={props.onPress}
      type="button"
    >
      <LineIcon
        className="enter-icon full-screen-icon"
        path="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
      />
      <LineIcon
        className="full-screen-icon leave-icon"
        path="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
      />
    </button>
  );
}

function Legend(props: LegendProps): ReactNode {
  return (
    <>
      <div data-element={LEGEND_PLACE}>{props.popup}</div>
      <button
        aria-controls="legend-popup"
        aria-expanded={props.isOpen}
        className="button legend-button"
        data-element="legend-button"
        onClick={(event) => {
          event.stopPropagation();
          props.onPress();
        }}
        type="button"
      >
        {props.children}
      </button>
    </>
  );
}

function Limbs(props: LimbsProps): ReactNode {
  return (
    <button
      className="button limbs-button"
      data-element="limbs-button"
      disabled={props.isDisabled}
      onClick={props.onPress}
      type="button"
    >
      {props.children}
    </button>
  );
}

function LineIcon({ className, path }: LineIconProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={ICON_SIZE_IN_PIXELS}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.9}
      viewBox="0 0 24 24"
      width={ICON_SIZE_IN_PIXELS}
    >
      <path d={path} />
    </svg>
  );
}

function Root(props: RootProps): ReactNode {
  return <div className="zoom-controls">{props.children}</div>;
}

function Tool({ label, onPress, sign, tool }: ToolProps): ReactNode {
  const { className, drawing } = toolLooks[tool];
  return (
    <button
      aria-label={label}
      className={className}
      data-element={tool}
      data-label={label}
      onClick={onPress}
      type="button"
    >
      {drawing ?? sign}
    </button>
  );
}

type FullScreenLook = { className: string; element: string };

type FullScreenProps = {
  isPressed: boolean;
  label: string;
  onPress: () => void;
  place: FullScreenPlace;
};

type LegendProps = { children: string; isOpen: boolean; onPress: () => void; popup: ReactNode };

type LimbsProps = { children: string; isDisabled: boolean; onPress: () => void };

type LineIconProps = { className?: string; path: string };

type RootProps = { children: ReactNode };

type ToolLook = { className: string; drawing: ReactNode };

type ToolProps = { label: string; onPress: () => void; sign?: string; tool: TreeTool };

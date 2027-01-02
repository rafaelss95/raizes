import type { ReactNode } from 'react';

const SIZE_IN_PIXELS = 20;

export enum ViewIconName {
  CANOPY = 'canopy',
  CIRCLE = 'circle',
  CUBE = 'cube',
  FAN = 'fan',
  LINES = 'lines',
  LIST = 'list',
  PIN = 'pin',
}

const drawings = {
  [ViewIconName.CANOPY]: {
    circles: [],
    path: 'M12 21v-7M7.500 15a4.500 4.500 0 0 1-1-8.800A5.500 5.500 0 0 1 17 6a4.600 4.600 0 0 1-.5 9z',
  },
  [ViewIconName.CIRCLE]: {
    circles: [
      { radius: 4, x: 12, y: 12 },
      { radius: 1.8, x: 5, y: 4.5 },
      { radius: 1.8, x: 19, y: 4.5 },
      { radius: 1.6, x: 12, y: 21 },
    ],
    path: 'M6.300 6l2.600 3M17.700 6l-2.600 3M12 16v3.300',
  },
  [ViewIconName.CUBE]: {
    circles: [],
    path: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500',
  },
  [ViewIconName.FAN]: {
    circles: [],
    path: 'M2.500 18a9.500 9.500 0 0 1 19 0zM7.500 18a4.500 4.500 0 0 1 9 0M12 13.500v-5M5.300 11.300l3.500 3.500M18.700 11.300l-3.500 3.500',
  },
  [ViewIconName.LINES]: {
    circles: [
      { radius: 2.5, x: 5.5, y: 5 },
      { radius: 2.5, x: 18.5, y: 5 },
      { radius: 2.5, x: 12, y: 19 },
    ],
    path: 'M8 5h8M12 5v11.500',
  },
  [ViewIconName.LIST]: {
    circles: [
      { radius: 1.7, x: 5, y: 6 },
      { radius: 1.7, x: 5, y: 12 },
      { radius: 1.7, x: 5, y: 18 },
    ],
    path: 'M10 6h10M10 12h10M10 18h10',
  },
  [ViewIconName.PIN]: {
    circles: [{ radius: 2.5, x: 12, y: 9.5 }],
    path: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21z',
  },
} satisfies Record<ViewIconName, IconDrawing>;

export function ViewIcon({ name }: ViewIconProps): ReactNode {
  const { circles, path }: IconDrawing = drawings[name];
  return (
    <svg
      aria-hidden="true"
      className="view-icon"
      fill="none"
      height={SIZE_IN_PIXELS}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.7}
      viewBox="0 0 24 24"
      width={SIZE_IN_PIXELS}
    >
      {circles.map(({ radius, x, y }) => (
        <circle cx={x} cy={y} key={`${String(x)} ${String(y)}`} r={radius} />
      ))}
      <path d={path} />
    </svg>
  );
}

type IconCircle = { radius: number; x: number; y: number };

type IconDrawing = { circles: ReadonlyArray<IconCircle>; path: string };

type ViewIconProps = { name: ViewIconName };

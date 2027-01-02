import type { ReactNode } from 'react';
import { memo } from 'react';

export enum ShapeLook {
  BORDER = 'border',
  HOME = 'home',
  HOME_EDGE = 'home-edge',
  LAND = 'land',
  LAND_EDGE = 'land-edge',
  STATE = 'state',
  STATE_CLOSE = 'state-close',
}

export enum WordLook {
  PLACE = 'place',
  SEA = 'sea',
  STATE = 'state',
}

const SCALE_TEXT_DROP_IN_PIXELS = 3;
const SCALE_TEXT_GAP_IN_PIXELS = 6;
const SCALE_TICK_IN_PIXELS = 5;
const WORD_DROP_IN_PIXELS = 12;
const wordMiddles = {
  [WordLook.PLACE]: '0.301em',
  [WordLook.SEA]: '0.285em',
  [WordLook.STATE]: '0.301em',
} as const satisfies Record<WordLook, string>;
export const MapShape = memo(ShapePath);

export function MapArea({ color, outline }: MapAreaProps): ReactNode {
  return <path className="map-shape" d={outline} data-look="area" fill={color} />;
}

export function MapDrawing({ children, height, width }: MapDrawingProps): ReactNode {
  return (
    <svg aria-hidden="true" className="map-drawing" height={height} width={width}>
      {children}
    </svg>
  );
}

export function MapLand({ children, x, y, zoom }: MapLandProps): ReactNode {
  const place = `translate(${String(x)} ${String(y)}) scale(${String(zoom)})`;
  return <g transform={place}>{children}</g>;
}

export function MapRouteLine(props: MapRouteLineProps): ReactNode {
  const { arrow, color, dash, line, opacity, width } = props;
  return (
    <g
      className="map-route"
      data-part="map-route"
      opacity={opacity}
      stroke={color}
      strokeWidth={width}
    >
      <path d={line} strokeDasharray={dash} />
      <path d={arrow} />
    </g>
  );
}

export function MapScaleBar({ text, width, x, y }: MapScaleBarProps): ReactNode {
  const top = y - SCALE_TICK_IN_PIXELS;
  const end = x + width;
  return (
    <g className="map-scale">
      <path
        className="map-scale-bar"
        d={`M${String(x)},${String(top)}V${String(y)}H${String(end)}V${String(top)}`}
      />
      <text x={end + SCALE_TEXT_GAP_IN_PIXELS} y={y - SCALE_TEXT_DROP_IN_PIXELS}>
        {text}
      </text>
    </g>
  );
}

export function MapWordLabel({ look, size, text, x, y }: MapWordLabelProps): ReactNode {
  const isPlace = look === WordLook.PLACE;
  return (
    <g className="map-word" data-look={look}>
      {isPlace ? <circle cx={x} cy={y} r={2} /> : null}
      <text dy={wordMiddles[look]} fontSize={size} x={x} y={isPlace ? y + WORD_DROP_IN_PIXELS : y}>
        {text}
      </text>
    </g>
  );
}

function ShapePath({ look, outline }: MapShapeProps): ReactNode {
  return <path className="map-shape" d={outline} data-look={look} />;
}

type MapAreaProps = { color: string; outline: string };

type MapDrawingProps = { children: ReactNode; height: number; width: number };

type MapLandProps = { children: ReactNode; x: number; y: number; zoom: number };

type MapRouteLineProps = {
  arrow: string;
  color: string;
  dash: string;
  line: string;
  opacity: number;
  width: number;
};

type MapScaleBarProps = { text: string; width: number; x: number; y: number };

type MapShapeProps = { look: ShapeLook; outline: string };

type MapWordLabelProps = { look: WordLook; size: number; text: string; x: number; y: number };

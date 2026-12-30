import type { FamilySide } from '#source/client/family/family-types';
import type { CanvasFrame } from '#source/client/scenes/camera/canvas-frame';
import type { MapCurve } from '#source/client/scenes/journey/map-geometry';
import type { PlaceGroup, TravelLeg } from '#source/client/scenes/map/map-types';
import { clamp } from '#source/client/motion/easing';
import { cssVariable } from '#source/client/page/dom';
import { curveBetween, pointOnCurve } from '#source/client/scenes/journey/map-geometry';
import { sideColor, sideOf } from '#source/client/scenes/map/map-people';

const ARROW_ANGLE = 0.55;
const CURVE_STEPS = 28;
const SHORTEST_ARROW_IN_PIXELS = 46;

export function drawRoutes(
  frame: CanvasFrame,
  routes: ReadonlyArray<MapRoute>,
  { litPlaceId, progress }: RouteLight,
): void {
  for (const [index, route] of routes.entries()) {
    const { count, end, side, start } = route;
    const isLit =
      litPlaceId == null ||
      start.placeIds.includes(litPlaceId) ||
      end.placeIds.includes(litPlaceId);
    const manyPeople = { opacity: isLit ? 0.75 : 0.16, width: 1.4 + Math.min(3, count * 0.6) };
    const line = progress == null ? manyPeople : { opacity: 1, width: 3 };
    const share = progress == null ? 1 : clamp(progress * routes.length - index);
    if (share > 0) {
      drawRoute(frame, route, { ...line, color: cssVariable(sideColor(side)), share });
    }
  }
}

export function mapRoutes(
  legs: ReadonlyArray<TravelLeg>,
  groups: ReadonlyArray<PlaceGroup>,
): ReadonlyArray<MapRoute> {
  const homes = new Map(groups.flatMap((group) => group.placeIds.map((id) => [id, group])));
  const legsByRoute = new Map<string, TravelLeg[]>();
  for (const leg of legs) {
    const key = `${homes.get(leg.from)?.key ?? ''}>${homes.get(leg.to)?.key ?? ''}`;
    legsByRoute.set(key, [legsByRoute.get(key) ?? [], leg].flat());
  }
  return [...legsByRoute.values()].flatMap((together) => {
    const [first] = together;
    const start = homes.get(first?.from ?? '');
    const end = homes.get(first?.to ?? '');
    return start == null || end == null || start === end
      ? []
      : [
          {
            count: together.length,
            end,
            isProbable: together.every(({ isProbable }) => isProbable),
            side: sideOf(together.map(({ personId }) => personId)),
            start,
          },
        ];
  });
}

function drawArrow({ context }: CanvasFrame, curve: ScreenCurve, width: number): void {
  const point = pointOnCurve(curve, curve.lastShare);
  const before = pointOnCurve(curve, curve.lastShare - Math.min(0.06, 8 / curve.distance));
  const angle = Math.atan2(point.y - before.y, point.x - before.x);
  const length = 5 + width;
  const wing = (turn: number): readonly [number, number] => [
    point.x - length * Math.cos(angle + turn),
    point.y - length * Math.sin(angle + turn),
  ];
  context.beginPath();
  context.moveTo(...wing(-ARROW_ANGLE));
  context.lineTo(point.x, point.y);
  context.lineTo(...wing(ARROW_ANGLE));
  context.stroke();
}

function drawRoute(
  frame: CanvasFrame,
  { end, isProbable, start }: MapRoute,
  { color, opacity, share, width }: RouteLine,
): void {
  const { context } = frame;
  const curve = curveBetween(start, end);
  const firstShare = Math.min(0.45, (start.diameter / 2 + 4) / curve.distance);
  const lastShare = Math.max(0.55, 1 - (end.diameter / 2 + 6) / curve.distance);
  const reached = firstShare + (lastShare - firstShare) * share;
  Object.assign(context, {
    globalAlpha: opacity,
    lineJoin: 'round',
    lineWidth: width,
    strokeStyle: color,
  });
  context.setLineDash(isProbable ? [width * 1.2 + 2, width + 5] : []);
  context.beginPath();
  for (let step = 0; step <= CURVE_STEPS; step += 1) {
    const { x, y } = pointOnCurve(
      curve,
      firstShare + ((reached - firstShare) * step) / CURVE_STEPS,
    );
    if (step === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  context.stroke();
  context.setLineDash([]);
  if (share === 1 && curve.distance > SHORTEST_ARROW_IN_PIXELS) {
    drawArrow(frame, { ...curve, lastShare }, width);
  }
  context.globalAlpha = 1;
}

export type MapRoute = {
  count: number;
  end: PlaceGroup;
  isProbable: boolean;
  side: FamilySide | null;
  start: PlaceGroup;
};

type ReachedShare = { lastShare: number };

type RouteLight = { litPlaceId: string | null; progress: number | null };

type RouteLine = { color: string; opacity: number; share: number; width: number };

type ScreenCurve = MapCurve & ReachedShare;

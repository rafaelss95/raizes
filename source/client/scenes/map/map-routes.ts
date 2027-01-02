import type { FamilySide } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { MapCurve } from '#source/client/scenes/journey/map-geometry';
import type { PlaceGroup, TravelLeg } from '#source/client/scenes/map/map-types';
import { clamp } from '#source/client/motion/easing';
import { curveBetween, pointOnCurve } from '#source/client/scenes/journey/map-geometry';
import { sideColor, sideOf } from '#source/client/scenes/map/map-people';

const ARROW_ANGLE = 0.55;
const CURVE_STEPS = 28;
const SHORTEST_ARROW_IN_PIXELS = 46;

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

export function shownRoutes(
  routes: ReadonlyArray<MapRoute>,
  { litPlaceId, progress }: RouteLight,
): ReadonlyArray<ShownRoute> {
  return routes.flatMap((route, index) => {
    const { count, end, isProbable, side, start } = route;
    const isLit =
      litPlaceId == null ||
      start.placeIds.includes(litPlaceId) ||
      end.placeIds.includes(litPlaceId);
    const manyPeople = { opacity: isLit ? 0.75 : 0.16, width: 1.4 + Math.min(3, count * 0.6) };
    const line = progress == null ? manyPeople : { opacity: 1, width: 3 };
    const share = progress == null ? 1 : clamp(progress * routes.length - index);
    const { width } = line;
    return share === 0
      ? []
      : [
          {
            ...line,
            ...routeLines(route, { share, width }),
            color: sideColor(side),
            dash: isProbable ? `${String(width * 1.2 + 2)} ${String(width + 5)}` : '',
            key: `${start.key}>${end.key}`,
          },
        ];
  });
}

function arrowLine(curve: ScreenCurve, width: number): string {
  const point = pointOnCurve(curve, curve.lastShare);
  const before = pointOnCurve(curve, curve.lastShare - Math.min(0.06, 8 / curve.distance));
  const angle = Math.atan2(point.y - before.y, point.x - before.x);
  const length = 5 + width;
  const wing = (turn: number): Point => ({
    x: point.x - length * Math.cos(angle + turn),
    y: point.y - length * Math.sin(angle + turn),
  });
  return lineThrough([wing(-ARROW_ANGLE), point, wing(ARROW_ANGLE)]);
}

function lineThrough(points: ReadonlyArray<Point>): string {
  return `M${points.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join('L')}`;
}

function routeLines({ end, start }: MapRoute, { share, width }: RouteReach): RouteLines {
  const curve = curveBetween(start, end);
  const firstShare = Math.min(0.45, (start.diameter / 2 + 4) / curve.distance);
  const lastShare = Math.max(0.55, 1 - (end.diameter / 2 + 6) / curve.distance);
  const reached = firstShare + (lastShare - firstShare) * share;
  const points = Array.from({ length: CURVE_STEPS + 1 }, (_step, index) =>
    pointOnCurve(curve, firstShare + ((reached - firstShare) * index) / CURVE_STEPS),
  );
  const hasArrow = share === 1 && curve.distance > SHORTEST_ARROW_IN_PIXELS;
  return {
    arrow: hasArrow ? arrowLine({ ...curve, lastShare }, width) : '',
    line: lineThrough(points),
  };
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

type RouteLines = { arrow: string; line: string };

type RouteLook = { color: string; dash: string; key: string; opacity: number; width: number };

type RouteReach = { share: number; width: number };

type ScreenCurve = MapCurve & ReachedShare;

export type ShownRoute = RouteLines & RouteLook;

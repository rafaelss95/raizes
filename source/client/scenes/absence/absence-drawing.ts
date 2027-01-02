import type { AbsentGeneration } from '#source/client/scenes/absence/absent-family';

export const DRAWING_HEIGHT_IN_PIXELS = 420;
export const DRAWING_WIDTH_IN_PIXELS = 360;
const CENTER = 0.5;
const EDGE_IN_PIXELS = 14;
const FARTHEST_ROWS_IN_PIXELS = 76;
const LARGEST_DOT_IN_PIXELS = 4.5;
const NAMES_WIDTH_IN_PIXELS = 124;
const SPACE_PER_DOT = 0.4;

export function absenceDrawing(
  generations: ReadonlyArray<AbsentGeneration>,
  path: ReadonlyArray<string>,
): ReadonlyArray<DrawnGeneration> {
  const onPath = new Set(path);
  const places = new Map<string, Place>();
  const gap = Math.min(
    FARTHEST_ROWS_IN_PIXELS,
    (DRAWING_HEIGHT_IN_PIXELS - EDGE_IN_PIXELS - EDGE_IN_PIXELS) / (generations.length - 1),
  );
  const start = (DRAWING_HEIGHT_IN_PIXELS - gap * (generations.length - 1)) * CENTER;
  const left = path.length === 0 ? EDGE_IN_PIXELS : NAMES_WIDTH_IN_PIXELS;
  return generations.map((people, depth) => {
    const y = start + gap * depth;
    const others = people.filter(({ id }) => !onPath.has(id));
    const orders = new Map(others.map(({ id }, order) => [id, order]));
    const space = (DRAWING_WIDTH_IN_PIXELS - EDGE_IN_PIXELS - left) / others.length;
    const radius = Math.min(LARGEST_DOT_IN_PIXELS, space * SPACE_PER_DOT);
    return people.map(({ id, parentId }) => {
      const isOnPath = onPath.has(id);
      const order = orders.get(id) ?? 0;
      const place = { x: isOnPath ? EDGE_IN_PIXELS : left + space * (order + CENTER), y };
      places.set(id, place);
      return {
        ...place,
        from: parentId == null ? null : (places.get(parentId) ?? null),
        id,
        isOnPath,
        radius: isOnPath ? LARGEST_DOT_IN_PIXELS : radius,
      };
    });
  });
}

type DotOrigin = { from: Place | null; id: string };

type DotShape = { isOnPath: boolean; radius: number };

type DrawnDot = DotOrigin & DotShape & Place;

export type DrawnGeneration = ReadonlyArray<DrawnDot>;

type Place = { x: number; y: number };

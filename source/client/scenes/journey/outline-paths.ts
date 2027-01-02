import type { WorldOutline } from '#source/client/scenes/journey/world-outlines';
import { areaOutline, worldOutline } from '#source/client/scenes/journey/world-outlines';

const paths = new Map<string, Path2D>();

export function areaPath(area: string): Path2D {
  return pathOf(areaOutline(area));
}

export function worldPath(name: WorldOutline): Path2D {
  return pathOf(worldOutline(name));
}

function pathOf(outline: string): Path2D {
  const path = paths.get(outline) ?? new Path2D(outline);
  paths.set(outline, path);
  return path;
}

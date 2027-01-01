export function bezierPoints(
  [start, firstControl, secondControl, end]: readonly [Point, Point, Point, Point],
  stepCount: number,
): ReadonlyArray<Point> {
  return [...Array.from({ length: stepCount + 1 }).keys()].map((index) => {
    const progress = index / stepCount;
    const remaining = 1 - progress;
    const along = (axis: keyof Point): number =>
      remaining * remaining * remaining * start[axis] +
      3 * remaining * remaining * progress * firstControl[axis] +
      3 * remaining * progress * progress * secondControl[axis] +
      progress * progress * progress * end[axis];
    return { x: along('x'), y: along('y') };
  });
}

export function ribbonPath(
  points: ReadonlyArray<Point>,
  startWidth: number,
  endWidth: number,
): string {
  const edges = points.map((point, index) => {
    const before = points[index - 1] ?? point;
    const after = points[index + 1] ?? point;
    const tangent = { x: after.x - before.x, y: after.y - before.y };
    const distance = Math.hypot(tangent.x, tangent.y) || 1;
    const half = (startWidth + (endWidth - startWidth) * (index / (points.length - 1))) / 2;
    const offset = { x: (-tangent.y / distance) * half, y: (tangent.x / distance) * half };
    return {
      left: { x: point.x + offset.x, y: point.y + offset.y },
      right: { x: point.x - offset.x, y: point.y - offset.y },
    };
  });
  const outlinePoints = [
    edges.map((edge) => edge.left),
    edges.map((edge) => edge.right).toReversed(),
  ].flat();
  return `M ${outlinePoints.map((point) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' L ')} Z`;
}

export type Point = { x: number; y: number };

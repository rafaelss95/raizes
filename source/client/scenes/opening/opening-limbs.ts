import type { Point } from '#source/client/motion/curves';
import type {
  OpeningNode,
  OpeningView,
  Painting,
} from '#source/client/scenes/opening/opening-types';
import { ribbonPath } from '#source/client/motion/curves';
import { easeOut } from '#source/client/motion/easing';
import { limbColor } from '#source/client/scenes/opening/night-colors';
import { litnessAt } from '#source/client/scenes/opening/opening-view';

const grownRows = new WeakMap<ReadonlyArray<OpeningNode>, Path2D>();

export function drawLimbs({ frame, scene, time, view }: Painting): void {
  const { context, scale } = frame;
  const { x, y } = view.placed({ x: 0, y: 0 });
  const zoom = scale * view.zoom;
  for (const row of scene.rows) {
    const limbs = row.filter(({ limbPoints }) => limbPoints.length > 0);
    const [first] = limbs;
    const growth = first == null ? 0 : growthAt(first, time);
    if (first == null || growth <= 0) {
      continue;
    }
    context.fillStyle = limbColor(litnessAt(scene, first.level, time));
    if (growth < 1) {
      for (const node of limbs) {
        context.fill(limbShape(node, growth, view));
      }
      continue;
    }
    context.setTransform(zoom, 0, 0, zoom, scale * x, scale * y);
    context.fill(grownRow(row));
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }
}

export function growthAt({ birthTime, growthTime }: OpeningNode, time: number): number {
  return easeOut((time - birthTime) / growthTime);
}

export function grownLimb({ limbPoints }: OpeningNode, growth: number): ReadonlyArray<Point> {
  const end = growth * (limbPoints.length - 1);
  const whole = Math.floor(end);
  const points = limbPoints.slice(0, whole + 1);
  const point = limbPoints[whole];
  const nextPoint = limbPoints[whole + 1];
  if (point == null || nextPoint == null) {
    return points;
  }
  const rest = end - whole;
  const head = {
    x: point.x + (nextPoint.x - point.x) * rest,
    y: point.y + (nextPoint.y - point.y) * rest,
  };
  return [...points, head];
}

function grownRow(row: ReadonlyArray<OpeningNode>): Path2D {
  const knownPath = grownRows.get(row);
  if (knownPath != null) {
    return knownPath;
  }
  const shapes = row.flatMap(({ endWidth, limbPoints, startWidth }) =>
    limbPoints.length === 0 ? [] : [ribbonPath(limbPoints, startWidth, endWidth)],
  );
  const path = new Path2D(shapes.join(' '));
  grownRows.set(row, path);
  return path;
}

function limbShape(node: OpeningNode, growth: number, { placed, zoom }: OpeningView): Path2D {
  const taper = node.startWidth + (node.endWidth - node.startWidth) * growth;
  return new Path2D(
    ribbonPath(
      grownLimb(node, growth).map((point) => placed(point)),
      node.startWidth * zoom * (0.35 + 0.65 * growth),
      Math.max(0.8, taper * zoom * 0.5),
    ),
  );
}

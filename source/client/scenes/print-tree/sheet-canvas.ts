import type { PrintSheet, ShapeLook } from '#source/client/scenes/print-tree/print-types';
import { shapePath } from '#source/client/scenes/print-tree/shape-path';

const seamLook: ShapeLook = { dash: [14, 9], opacity: 0.75, stroke: '#7a6444', width: 2.4 };

export function drawSheet(canvas: HTMLCanvasElement, sheet: PrintSheet, width: number): void {
  const scale = width / sheet.width;
  Object.assign(canvas, { height: Math.round(sheet.height * scale), width: Math.round(width) });
  const context = canvas.getContext('2d');
  if (context == null) {
    return;
  }
  Object.assign(context, { fillStyle: sheet.background });
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (const shape of sheet.shapes) {
    const { place } = shape;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (place != null) {
      context.transform(place.scale, 0, 0, place.scale, place.x, place.y);
    }
    drawPath(context, new Path2D(shapePath(shape)), shape);
  }
  const seams = seamsPath(sheet);
  if (seams.length > 0) {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    drawPath(context, new Path2D(seams), seamLook);
  }
}

function drawPath(
  context: CanvasRenderingContext2D,
  path: Path2D,
  { dash, fill, opacity = 1, stroke, width = 1 }: ShapeLook,
): void {
  context.setLineDash([...(dash ?? [])]);
  Object.assign(context, { globalAlpha: opacity, lineJoin: 'round', lineWidth: width });
  if (fill != null) {
    Object.assign(context, { fillStyle: fill });
    context.fill(path);
  }
  if (stroke != null) {
    Object.assign(context, { strokeStyle: stroke });
    context.stroke(path);
  }
}

function seamsPath({ grid: { across, down }, height, width }: PrintSheet): string {
  const columns = Array.from(
    { length: across - 1 },
    (_seam, index) => `M${(width * (index + 1)) / across} 0V${height}`,
  );
  const lines = Array.from(
    { length: down - 1 },
    (_seam, index) => `M0 ${(height * (index + 1)) / down}H${width}`,
  );
  return [columns, lines].flat().join('');
}

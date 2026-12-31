import type { PrintShape, PrintSheet } from '#source/client/scenes/print-tree/print-types';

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
    drawPath(context, new Path2D(shape.path), shape);
  }
}

function drawPath(
  context: CanvasRenderingContext2D,
  path: Path2D,
  { dash, fill, opacity = 1, stroke, width = 1 }: PrintShape,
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

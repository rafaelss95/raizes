import type { Point } from '#source/client/motion/curves';
import type {
  BookSurface,
  Drawing,
  ImageArea,
  PressedText,
  ShapeLook,
} from '#source/client/scenes/book/book-press';
import { loadedSource } from '#source/client/scenes/book/book-pictures';
import { BookFont, pageSize } from '#source/client/scenes/book/book-types';
import { canvasContext, fillCircle, traceCircle } from '#source/client/scenes/camera/canvas-frame';

const PAPER_TINT = '#f6e8c8';
const fontStyles = {
  [BookFont.BOLD]: 'bold',
  [BookFont.ITALIC]: 'italic',
  [BookFont.REGULAR]: 'normal',
} satisfies Record<BookFont, string>;

export class SamplePage implements BookSurface {
  readonly #isTinted: boolean;
  readonly #photos: PlacedPhoto[] = [];
  #strokes: Stroke[] = [];

  constructor(isTinted: boolean) {
    this.#isTinted = isTinted;
  }

  async drawOn(canvas: HTMLCanvasElement): Promise<boolean> {
    const context = canvasContext(canvas);
    const scale = canvas.width / pageSize.width;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    for (const stroke of this.#strokes) {
      stroke(context);
    }
    if (this.#isTinted && this.#photos.length === 0) {
      Object.assign(context, { fillStyle: PAPER_TINT, globalCompositeOperation: 'multiply' });
      context.fillRect(0, 0, pageSize.width, pageSize.height);
      Object.assign(context, { globalCompositeOperation: 'source-over' });
    }
    const shown = await Promise.all(
      this.#photos.map(async ({ area, file, missing }) => {
        const source = await loadedSource(file);
        if (source != null) {
          drawPhoto(context, source, area);
          return true;
        }
        for (const stroke of missing) {
          stroke(context);
        }
        return false;
      }),
    );
    return shown.every(Boolean);
  }

  ellipse({ x, y }: Point, radius: number, { border, borderWidth = 0.8, fill }: ShapeLook): void {
    this.#strokes.push((context) => {
      if (fill != null) {
        fillCircle({ context }, { radius, x, y }, fill);
      }
      if (border != null) {
        traceCircle({ context }, { radius, x, y });
        Object.assign(context, { lineWidth: borderWidth, strokeStyle: border });
        context.stroke();
      }
    });
  }

  line(start: Point, end: Point, color: string): void {
    this.#strokes.push((context) => {
      Object.assign(context, { lineWidth: 0.6, strokeStyle: color });
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.stroke();
    });
  }

  path(data: string, look: ShapeLook): void {
    this.#strokes.push((context) => {
      drawPath(context, new Path2D(data), look);
    });
  }

  photo(file: string, area: ImageArea, writeMissing: () => void): Promise<boolean> {
    const strokes = this.#strokes;
    const missing: Stroke[] = [];
    this.#strokes = missing;
    writeMissing();
    this.#strokes = strokes;
    this.#photos.push({ area, file, missing });
    return Promise.resolve(true);
  }

  picture({ draw }: Drawing, { height, width, x, y }: ImageArea): Promise<void> {
    this.#strokes.push((context) => {
      const canvas = document.createElement('canvas');
      Object.assign(canvas, { height: context.canvas.height, width: context.canvas.width });
      draw(canvasContext(canvas), canvas);
      context.drawImage(canvas, x, y, width, height);
    });
    return Promise.resolve();
  }

  rectangle({ height, width, x, y }: ImageArea, look: ShapeLook): void {
    const { border, borderWidth = 0.8, fill } = look;
    this.#strokes.push((context) => {
      if (fill != null) {
        Object.assign(context, { fillStyle: fill });
        context.fillRect(x, y, width, height);
      }
      if (border != null) {
        Object.assign(context, { lineWidth: borderWidth, strokeStyle: border });
        context.strokeRect(x, y, width, height);
      }
    });
  }

  text(text: string, { angle = 0, color, font, size, width, x, y }: PressedText): void {
    this.#strokes.push((context) => {
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      Object.assign(context, {
        fillStyle: color,
        font: `${fontStyles[font]} ${String(size)}px "Times New Roman", Times, serif`,
        textAlign: 'start',
      });
      context.fillText(text, 0, 0, Math.max(1, width));
      context.restore();
    });
  }
}

function drawPath(
  context: CanvasRenderingContext2D,
  path: Path2D,
  { border, borderWidth = 0.8, fill, opacity = 1 }: ShapeLook,
): void {
  if (fill != null) {
    Object.assign(context, { fillStyle: fill, globalAlpha: opacity });
    context.fill(path);
    Object.assign(context, { globalAlpha: 1 });
  }
  if (border != null) {
    Object.assign(context, { lineWidth: borderWidth, strokeStyle: border });
    context.stroke(path);
  }
}

function drawPhoto(
  context: CanvasRenderingContext2D,
  source: HTMLImageElement,
  { height, width, x, y }: ImageArea,
): void {
  const scale = Math.min(width / source.naturalWidth, height / source.naturalHeight);
  const drawn = { height: source.naturalHeight * scale, width: source.naturalWidth * scale };
  context.drawImage(source, x + (width - drawn.width) / 2, y, drawn.width, drawn.height);
}

type PlacedPhoto = { area: ImageArea; file: string; missing: ReadonlyArray<Stroke> };

type Stroke = (context: CanvasRenderingContext2D) => void;

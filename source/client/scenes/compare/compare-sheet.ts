import type { DocumentSheet, FamilyDocument } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { Camera, CameraFlight, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { CameraLimits } from '#source/client/scenes/camera/camera-gestures';
import type { MarkedLine } from '#source/client/scenes/compare/compare-lines';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
import { isMotionReduced } from '#source/client/page/dom';
import { fitToScreen } from '#source/client/scenes/camera/camera';
import { advancedFlight } from '#source/client/scenes/camera/camera-flight';
import { addCameraGestures, boundedCamera } from '#source/client/scenes/camera/camera-gestures';
import {
  canvasContext,
  canvasSize,
  prepareCanvas,
} from '#source/client/scenes/camera/canvas-frame';
import { boxAround, linesOf } from '#source/client/scenes/compare/compare-lines';
import { drawSheet } from '#source/client/scenes/documents/sheet-drawing';
import {
  boxOnSheet,
  lineBounds,
  lineEdgesAt,
  onSheet,
} from '#source/client/scenes/documents/sheet-geometry';
import {
  loadedPicture,
  pictureFor,
  releasePicture,
} from '#source/client/scenes/documents/sheet-pictures';

const FLIGHT_IN_MILLISECONDS = 420;
const LINE_REACH_IN_PIXELS = 12;
const MARK_COLOR = '#ffdf95';
const MARK_OPACITY = 0.7;
const SHARPNESS = 2;
const TABLE_COLOR = '#040404';

export class CompareSheet {
  readonly #canvas: HTMLCanvasElement;
  #camera: PlacedCamera | null = null;
  #familyDocument: FamilyDocument | null = null;
  #flight: CameraFlight | null = null;
  #image: SheetImage | null = null;
  #lastFrame = 0;
  #marked: ReadonlyArray<MarkedLine> = [];
  #request = 0;
  #sheetIndex = 0;
  readonly #size: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, onLine: (line: MarkedLine) => void) {
    this.#canvas = canvas;
    addCameraGestures(canvas, {
      camera: () => this.#camera,
      change: (camera) => {
        this.#flight = null;
        this.#place(camera);
      },
      limits: () => this.#limits(),
      tap: (point) => {
        const line = this.#lineAt(point);
        if (line != null) {
          onLine(line);
        }
      },
    });
    this.#size = new ResizeObserver(() => {
      this.#frame(false);
    });
    this.#size.observe(canvas);
  }

  get sheetIndex(): number {
    return this.#sheetIndex;
  }

  close(): void {
    this.#forget();
    this.#size.unobserve(this.#canvas);
  }

  mark(marked: ReadonlyArray<MarkedLine>): void {
    this.#marked = marked;
    this.#frame(true);
  }

  async show(
    familyDocument: FamilyDocument,
    sheetIndex: number,
    marked: ReadonlyArray<MarkedLine>,
  ): Promise<boolean> {
    this.#forget();
    this.#familyDocument = familyDocument;
    this.#sheetIndex = sheetIndex;
    this.#marked = marked;
    const { height, width } = prepareCanvas(this.#canvas, SHARPNESS);
    canvasContext(this.#canvas).clearRect(0, 0, width, height);
    const file = familyDocument.sheets[sheetIndex]?.file;
    const image = file == null ? [] : await loadedPicture(file);
    if (this.#familyDocument !== familyDocument || this.#sheetIndex !== sheetIndex) {
      releasePicture(image);
      return false;
    }
    this.#image = image;
    this.#frame(false);
    return true;
  }

  zoom(factor: number): void {
    const limits = this.#limits();
    if (this.#camera != null && limits != null) {
      const { width, x, y } = this.#flight?.to ?? this.#camera;
      this.#flyTo(boundedCamera({ width: width * factor, x, y }, limits));
    }
  }

  #draw(now: number): void {
    this.#request = 0;
    const sheet = this.#sheet();
    if (this.#image == null || this.#camera == null || sheet == null) {
      return;
    }
    if (this.#flight != null) {
      const elapsed = now - this.#lastFrame;
      const { camera, flight } = advancedFlight(this.#flight, elapsed, FLIGHT_IN_MILLISECONDS);
      this.#flight = flight;
      this.#camera = { ...camera, middle: this.#camera.middle };
    }
    this.#lastFrame = now;
    this.#paint(sheet, this.#image, this.#camera);
    if (this.#flight != null) {
      this.#wake();
    }
  }

  #flyTo(to: Camera): void {
    if (this.#camera == null || isMotionReduced()) {
      this.#place(to);
      return;
    }
    this.#flight = { from: this.#camera, progress: 0, to };
    this.#lastFrame = performance.now();
    this.#wake();
  }

  #forget(): void {
    cancelAnimationFrame(this.#request);
    releasePicture(this.#image ?? []);
    this.#camera = null;
    this.#familyDocument = null;
    this.#flight = null;
    this.#image = null;
    this.#request = 0;
  }

  #frame(isFlying: boolean): void {
    const sheet = this.#sheet();
    const screen = canvasSize(this.#canvas);
    if (sheet == null || this.#image == null || screen.width === 0) {
      return;
    }
    const box = boxAround(this.#marked.filter((line) => line.sheet === this.#sheetIndex));
    const camera = fitToScreen(boxOnSheet(sheet, box ?? sheet.page), screen);
    if (isFlying) {
      this.#flyTo(camera);
    } else {
      this.#flight = null;
      this.#place(camera);
    }
  }

  #limits(): CameraLimits | null {
    const sheet = this.#sheet();
    return sheet == null
      ? null
      : {
          box: boxOnSheet(sheet, sheet.page),
          maximumWidth: fitToScreen(sheet.page, canvasSize(this.#canvas), 1.25).width,
          minimumWidth: 260,
        };
  }

  #lineAt(point: Point): MarkedLine | null {
    const sheet = this.#sheet();
    if (this.#camera == null || sheet == null || this.#familyDocument == null) {
      return null;
    }
    const { clientWidth } = this.#canvas;
    const scale = clientWidth / this.#camera.width;
    const x = this.#camera.x + (point.x - clientWidth / 2) / scale - sheet.offset;
    const y = this.#camera.y + (point.y - this.#camera.middle) / scale;
    const reach = LINE_REACH_IN_PIXELS / scale;
    const lines = linesOf(this.#familyDocument).filter((each) => each.sheet === this.#sheetIndex);
    return lines.find(({ line }) => isOnLine(line.box, { x, y }, reach)) ?? null;
  }

  #paint(sheet: DocumentSheet, image: SheetImage, camera: PlacedCamera): void {
    const canvas = this.#canvas;
    const { context, height, width } = prepareCanvas(canvas, SHARPNESS);
    const source = pictureFor(image, (sheet.width * canvas.width) / camera.width);
    const scale = width / camera.width;
    this.#camera = { ...camera, middle: height / 2 };
    Object.assign(context, { fillStyle: TABLE_COLOR });
    context.fillRect(0, 0, width, height);
    if (source == null) {
      return;
    }
    context.save();
    context.translate(width / 2 - camera.x * scale, height / 2 - camera.y * scale);
    context.scale(scale, scale);
    context.imageSmoothingQuality = 'high';
    drawSheet({ context }, { image: source, index: this.#sheetIndex, sheet });
    context.globalAlpha = MARK_OPACITY;
    context.globalCompositeOperation = 'multiply';
    context.fillStyle = MARK_COLOR;
    for (const { line, sheet: lineSheet } of this.#marked) {
      if (lineSheet !== this.#sheetIndex) {
        continue;
      }
      traceLine(context, sheet, line.box);
      context.fill();
    }
    context.restore();
  }

  #place(camera: Camera): void {
    this.#camera = { ...camera, middle: this.#canvas.clientHeight / 2 };
    this.#wake();
  }

  #sheet(): DocumentSheet | null {
    return this.#familyDocument?.sheets[this.#sheetIndex] ?? null;
  }

  #wake(): void {
    if (this.#request === 0) {
      this.#request = requestAnimationFrame((now) => {
        this.#draw(now);
      });
    }
  }
}

function isOnLine(box: LineBox, { x, y }: Point, reach: number): boolean {
  const { bottom, top } = lineEdgesAt(box, x);
  const { endX, startX } = lineBounds(box);
  return x > startX - reach && x < endX + reach && y > top - reach && y < bottom + reach;
}

function traceLine(context: CanvasRenderingContext2D, sheet: DocumentSheet, box: LineBox): void {
  const [startX, startTop, startBottom, endX, endTop, endBottom] = box;
  context.beginPath();
  context.moveTo(onSheet(sheet, startX), startTop);
  context.lineTo(onSheet(sheet, endX), endTop);
  context.lineTo(onSheet(sheet, endX), endBottom);
  context.lineTo(onSheet(sheet, startX), startBottom);
  context.closePath();
}

type LineBox = Parameters<typeof lineEdgesAt>[0];

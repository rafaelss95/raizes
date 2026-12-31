import type {
  DocumentPassage,
  DocumentSheet,
  FamilyDocument,
} from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { Camera, CameraFlight, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { CameraLimits } from '#source/client/scenes/camera/camera-gestures';
import type { FramePace } from '#source/client/scenes/camera/frame-pace';
import type { DocumentReading } from '#source/client/scenes/documents/document-drawing';
import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type {
  LinePlace,
  ReadingScript,
  ReadingStep,
} from '#source/client/scenes/documents/reading-script';
import type { LineBox } from '#source/client/scenes/documents/sheet-geometry';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
import type { SlidingReading } from '#source/client/scenes/documents/sheet-slide';
import type { FoundPlace } from '#source/client/search/document-hit';
import { clamp } from '#source/client/motion/easing';
import { isMotionReduced } from '#source/client/page/dom';
import { fitToScreen } from '#source/client/scenes/camera/camera';
import { advancedFlight } from '#source/client/scenes/camera/camera-flight';
import {
  canvasContext,
  canvasSize,
  prepareCanvas,
} from '#source/client/scenes/camera/canvas-frame';
import { adjustedPace, filmSeconds } from '#source/client/scenes/camera/frame-pace';
import { drawDocument } from '#source/client/scenes/documents/document-drawing';
import { followText, showSheetPlace } from '#source/client/scenes/documents/document-page';
import {
  buildReadingScript,
  lineStep,
  sheetCamera,
  stepAt,
} from '#source/client/scenes/documents/reading-script';
import {
  boxOnSheet,
  lineEdgesAt,
  onSheet,
  sheetAt,
} from '#source/client/scenes/documents/sheet-geometry';
import { drawSheetSlide } from '#source/client/scenes/documents/sheet-slide';

const FLIGHT_IN_MILLISECONDS = 650;
const LONGEST_FRAME_IN_MILLISECONDS = 50;
const NAME_MARGIN_IN_PIXELS = 8;
const NEAR_START_SHARE = 0.3;
const PHONE_WIDTH_IN_PIXELS = 600;
const SLIDE_IN_MILLISECONDS = 420;

export class DocumentReader {
  readonly #elements: DocumentElements;
  #camera: PlacedCamera | null = null;
  #drawn: DocumentReading | null = null;
  #elapsed = 0;
  #familyDocument: FamilyDocument | null = null;
  #flight: CameraFlight | null = null;
  #freeCamera: Camera | null = null;
  #images: ReadonlyArray<SheetImage> | null = null;
  #lastFrame = 0;
  #pace: FramePace = { sharpness: 2, slowFrameCount: 0 };
  #request = 0;
  #restingPlace: RestingPlace | null = null;
  #script: ReadingScript | null = null;
  #slide: ReaderSlide | null = null;

  constructor(elements: DocumentElements) {
    this.#elements = elements;
  }

  get camera(): PlacedCamera | null {
    return this.#camera;
  }

  get familyDocument(): FamilyDocument | null {
    return this.#familyDocument;
  }

  get isFinished(): boolean {
    return this.#script != null && this.#elapsed >= this.#script.total;
  }

  get isReady(): boolean {
    return this.#script != null;
  }

  get shownSheetIndex(): number {
    return this.#shownStep()?.targetSheet ?? 0;
  }

  close(): void {
    cancelAnimationFrame(this.#request);
    this.#drawn = null;
    this.#familyDocument = null;
    this.#images = null;
    this.#request = 0;
    this.#script = null;
    this.#slide = null;
  }

  goToLine({ lineIndex, passageIndex }: LinePlace): void {
    const passage = this.#familyDocument?.passages[passageIndex];
    const line = passage?.lines[lineIndex];
    const step = this.#script == null ? null : lineStep(this.#script, { lineIndex, passageIndex });
    if (passage == null || line == null || step == null) {
      return;
    }
    if (this.isFinished && passage.sheet === this.#shownStep()?.sheetIndex) {
      this.#restingPlace = { passageIndex, sheetIndex: passage.sheet };
      this.#flyTo(this.#lineView(passage, line.box));
      return;
    }
    this.#elapsed = step.startTime;
    this.#flight = null;
    this.#slide = null;
    this.#freeCamera = null;
    this.#restingPlace = null;
    this.#wake();
  }

  goToSheet(sheetIndex: number): void {
    const { passages = [], sheets = [] } = this.#familyDocument ?? {};
    const sheet = sheets[sheetIndex];
    if (this.#script == null || sheet == null) {
      return;
    }
    const passageIndex = passages.findIndex((passage) => passage.sheet === sheetIndex);
    this.#slide = this.#slideTo(sheetIndex);
    this.#restingPlace = { passageIndex, sheetIndex };
    this.#elapsed = Math.max(this.#elapsed, this.#script.total);
    this.#flight = null;
    this.#freeCamera = sheetCamera(sheet, canvasSize(this.#elements.canvas));
    this.#wake();
  }

  limits(): CameraLimits | null {
    const sheet = this.#shownSheet();
    if (sheet == null) {
      return null;
    }
    const screen = canvasSize(this.#elements.canvas);
    return {
      box: boxOnSheet(sheet, sheet.page),
      maximumWidth: fitToScreen(sheet.page, screen, 1.25).width,
      minimumWidth: 260,
    };
  }

  measure(): void {
    if (this.#familyDocument != null && this.#images != null) {
      const screen = canvasSize(this.#elements.canvas);
      this.#script = buildReadingScript(this.#familyDocument, screen);
      this.#wake();
    }
  }

  moveTo(camera: Camera): void {
    if (this.#script == null) {
      return;
    }
    const step = this.#shownStep();
    if (step != null) {
      this.#restingPlace = { passageIndex: step.passageIndex, sheetIndex: step.targetSheet };
    }
    if (this.#camera != null) {
      this.#camera = { ...camera, middle: this.#camera.middle };
    }
    this.#elapsed = Math.max(this.#elapsed, this.#script.total);
    this.#flight = null;
    this.#freeCamera = camera;
    this.#slide = null;
    this.#wake();
  }

  open(familyDocument: FamilyDocument): void {
    const { canvas } = this.#elements;
    this.#elapsed = 0;
    this.#familyDocument = familyDocument;
    this.#flight = null;
    this.#freeCamera = null;
    this.#restingPlace = null;
    this.#script = null;
    this.#slide = null;
    const { height, width } = prepareCanvas(canvas, this.#pace.sharpness);
    canvasContext(canvas).clearRect(0, 0, width, height);
  }

  personAt(point: Point): string | null {
    const sheet = this.#shownSheet();
    if (this.#camera == null || sheet == null) {
      return null;
    }
    const { clientWidth } = this.#elements.canvas;
    const scale = clientWidth / this.#camera.width;
    const x = this.#camera.x + (point.x - clientWidth / 2) / scale - sheet.offset;
    const y = this.#camera.y + (point.y - this.#camera.middle) / scale;
    const { passages = [], sheets = [] } = this.#familyDocument ?? {};
    const lines = passages.flatMap((passage) =>
      sheets[passage.sheet] === sheet ? passage.lines : [],
    );
    return nameAt(lines, { x, y });
  }

  readAgain(): void {
    this.#elapsed = 0;
    this.#flight = null;
    this.#freeCamera = null;
    this.#restingPlace = null;
    this.#slide = null;
    this.#elements.text.scrollTo({ top: 0 });
    this.#wake();
  }

  showLine({ lineIndex, passageIndex, share }: FoundPlace): void {
    const passage = this.#familyDocument?.passages[passageIndex];
    const line = passage?.lines[lineIndex];
    if (this.#script == null || passage == null || line == null) {
      return;
    }
    this.#elapsed = this.#script.total;
    this.#flight = null;
    this.#slide = null;
    this.#restingPlace = { passageIndex, sheetIndex: passage.sheet };
    this.#freeCamera = this.#lineView(passage, line.box, share);
    this.#wake();
  }

  skip(): void {
    const target = this.#script?.steps.at(-1)?.camera;
    if (this.#script != null && !this.isFinished) {
      this.#elapsed = this.#script.total;
      this.#freeCamera = this.#camera;
      if (target != null) {
        this.#flyTo(target);
      }
    }
    this.#wake();
  }

  start(images: ReadonlyArray<SheetImage>): void {
    this.#images = images;
    this.measure();
    if (isMotionReduced()) {
      this.#elapsed = this.#script?.total ?? 0;
    }
  }

  #advance(elapsed: number): void {
    if (!this.isFinished) {
      this.#elapsed += filmSeconds(elapsed);
    }
    if (this.#flight != null) {
      const { camera, flight } = advancedFlight(this.#flight, elapsed, FLIGHT_IN_MILLISECONDS);
      this.#flight = flight;
      this.#freeCamera = camera;
    }
    if (this.#slide != null) {
      const progress =
        this.#slide.progress +
        Math.min(LONGEST_FRAME_IN_MILLISECONDS, elapsed) / SLIDE_IN_MILLISECONDS;
      this.#slide = progress >= 1 ? null : { ...this.#slide, progress };
    }
  }

  #draw(now: number): void {
    const familyDocument = this.#familyDocument;
    const images = this.#images;
    const script = this.#script;
    this.#request = 0;
    if (familyDocument == null || images == null || script == null) {
      return;
    }
    const elapsed = now - this.#lastFrame;
    const earlierTime = this.#elapsed;
    this.#lastFrame = now;
    this.#pace = adjustedPace(this.#pace, elapsed);
    this.#advance(elapsed);
    const step = this.#shownStep();
    if (step == null) {
      return;
    }
    if (images[step.sheetIndex] == null || images[step.targetSheet] == null) {
      this.#elapsed = earlierTime;
      this.#requestFrame();
      return;
    }
    this.#camera = this.#drawReading({
      familyDocument,
      freeCamera: this.#freeCamera,
      images,
      script,
      step,
      time: this.#elapsed,
    });
    followText(this.#elements, script, this.#elapsed);
    showSheetPlace(this.#elements, {
      sheetCount: familyDocument.sheets.length,
      sheetIndex: this.shownSheetIndex,
    });
    if (!this.isFinished || this.#flight != null || this.#slide != null) {
      this.#requestFrame();
    }
  }

  #drawReading(reading: DocumentReading): PlacedCamera {
    const { canvas } = this.#elements;
    const { sharpness } = this.#pace;
    const { freeCamera } = reading;
    if (this.#slide == null || freeCamera == null) {
      this.#drawn = reading;
      return drawDocument(canvas, reading, sharpness);
    }
    const arrival = { ...reading, freeCamera };
    this.#drawn = arrival;
    return drawSheetSlide(canvas, { ...this.#slide, arrival }, sharpness);
  }

  #flyTo(to: Camera): void {
    if (this.#camera != null) {
      this.#flight = { from: this.#camera, progress: 0, to };
      this.#wake();
    }
  }

  #lineView(passage: DocumentPassage, box: LineBox, share = NEAR_START_SHARE): Camera {
    const [startX, startTop, , endX, , endBottom] = box;
    const sheet = sheetAt(this.#familyDocument?.sheets ?? [], passage.sheet);
    const shownShare = clamp(share, NEAR_START_SHARE, 1 - NEAR_START_SHARE);
    const isNarrow = this.#elements.canvas.clientWidth < PHONE_WIDTH_IN_PIXELS;
    return {
      width: (endX - startX) * (isNarrow ? 0.6 : 1.05),
      x: onSheet(sheet, isNarrow ? startX + (endX - startX) * shownShare : (startX + endX) / 2),
      y: (startTop + endBottom) / 2,
    };
  }

  #requestFrame(): void {
    this.#request = requestAnimationFrame((now) => {
      this.#draw(now);
    });
  }

  #shownSheet(): DocumentSheet | null {
    const sheets = this.#familyDocument?.sheets ?? [];
    return sheets[this.shownSheetIndex] ?? null;
  }

  #shownStep(): ReadingStep | null {
    const step = this.#script == null ? null : stepAt(this.#script, this.#elapsed);
    if (step == null || this.#restingPlace == null) {
      return step;
    }
    const { passageIndex, sheetIndex } = this.#restingPlace;
    return { ...step, passageIndex, sheetIndex, targetSheet: sheetIndex };
  }

  #slideTo(sheetIndex: number): ReaderSlide | null {
    const shownIndex = this.shownSheetIndex;
    if (this.#drawn == null || this.#camera == null || isMotionReduced()) {
      return null;
    }
    if (sheetIndex === shownIndex) {
      return this.#slide;
    }
    const { departure: earlier, progress = 1 } = this.#slide ?? {};
    return {
      departure: { ...this.#drawn, freeCamera: this.#camera },
      isForward: sheetIndex > shownIndex,
      progress: earlier?.step.targetSheet === sheetIndex ? 1 - progress : 0,
    };
  }

  #wake(): void {
    if (this.#request === 0 && this.#familyDocument != null) {
      this.#lastFrame = performance.now();
      this.#requestFrame();
    }
  }
}

function nameAt(lines: DocumentPassage['lines'], { x, y }: Point): string | null {
  for (const { box, names = [] } of lines) {
    const { bottom, top } = lineEdgesAt(box, x);
    const name = names.find(({ end, start }) => x > start && x < end);
    if (name != null && y > top - NAME_MARGIN_IN_PIXELS && y < bottom + NAME_MARGIN_IN_PIXELS) {
      return name.personId;
    }
  }
  return null;
}

type ReaderSlide = { departure: SlidingReading; isForward: boolean; progress: number };

type RestingPlace = { passageIndex: number; sheetIndex: number };

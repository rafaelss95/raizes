import type { DocumentSheet, FamilyDocument, TextPlace } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { Camera, CameraFlight, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { CameraLimits } from '#source/client/scenes/camera/camera-gestures';
import type { FramePace } from '#source/client/scenes/camera/frame-pace';
import type { DocumentReading } from '#source/client/scenes/documents/document-drawing';
import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type { PlaceMark } from '#source/client/scenes/documents/place-mark';
import type { RestingPlace } from '#source/client/scenes/documents/place-view';
import type {
  LinePlace,
  ReadingScript,
  ReadingStep,
} from '#source/client/scenes/documents/reading-script';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
import type { ReaderSlide } from '#source/client/scenes/documents/sheet-slide';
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
import { advancedMark } from '#source/client/scenes/documents/place-mark';
import { placeView } from '#source/client/scenes/documents/place-view';
import { drawReadingLens } from '#source/client/scenes/documents/reading-lens';
import {
  buildReadingScript,
  sheetCamera,
  stepAt,
  StepKind,
} from '#source/client/scenes/documents/reading-script';
import { ReadingStage, readingStage } from '#source/client/scenes/documents/reading-stage';
import { boxOnSheet } from '#source/client/scenes/documents/sheet-geometry';
import { lineAt, nameAt, pointOnSheet } from '#source/client/scenes/documents/sheet-points';
import {
  advancedSlide,
  drawSheetSlide,
  startedSlide,
} from '#source/client/scenes/documents/sheet-slide';

const FLIGHT_IN_MILLISECONDS = 650;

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
  #mark: PlaceMark | null = null;
  #pace: FramePace = { sharpness: 2, slowFrameCount: 0 };
  #pointer: Point | null = null;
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

  get shownSheetIndex(): number {
    return this.#shownStep()?.targetSheet ?? 0;
  }

  get stage(): ReadingStage {
    return readingStage(this.#script, this.#elapsed);
  }

  close(): void {
    cancelAnimationFrame(this.#request);
    this.#drawn = null;
    this.#familyDocument = null;
    this.#images = null;
    this.#pointer = null;
    this.#request = 0;
    this.#script = null;
    this.#slide = null;
  }

  goToPassage(passageIndex: number): void {
    const step = this.#script?.steps.find(
      ({ kind, passageIndex: index }) => index === passageIndex && kind === StepKind.APPROACH,
    );
    if (step != null && !this.#isFinished()) {
      this.#elapsed = step.startTime;
      this.#wake();
    }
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
    this.#mark = null;
    this.#restingPlace = null;
    this.#script = null;
    this.#slide = null;
    const { height, width } = prepareCanvas(canvas, this.#pace.sharpness);
    canvasContext(canvas).clearRect(0, 0, width, height);
  }

  lineAt(point: Point): LinePlace | null {
    const place = this.#placeOnSheet(point);
    return place == null || this.#familyDocument == null
      ? null
      : lineAt(this.#familyDocument, this.shownSheetIndex, place);
  }

  personAt(point: Point): string | null {
    const place = this.#placeOnSheet(point);
    const { passages = [] } = this.#familyDocument ?? {};
    const lines = passages.flatMap((passage) =>
      passage.sheet === this.shownSheetIndex ? passage.lines : [],
    );
    return place == null ? null : nameAt(lines, place);
  }

  pointAt(point: Point | null): void {
    this.#pointer = point;
    if (this.#isFinished()) {
      this.#wake();
    }
  }

  readAgain(): void {
    this.#elapsed = 0;
    this.#flight = null;
    this.#freeCamera = null;
    this.#mark = null;
    this.#restingPlace = null;
    this.#slide = null;
    this.#elements.text.scrollTo({ top: 0 });
    this.#wake();
  }

  showPlaces(places: ReadonlyArray<TextPlace>): void {
    const familyDocument = this.#familyDocument;
    const screen = canvasSize(this.#elements.canvas);
    const view = familyDocument == null ? null : placeView(familyDocument, places, screen);
    if (this.#script == null || view == null) {
      return;
    }
    const { camera, passageIndex, sheetIndex } = view;
    const isFlying = sheetIndex === this.shownSheetIndex && !isMotionReduced();
    this.#slide = isFlying ? null : this.#slideTo(sheetIndex);
    this.#restingPlace = { passageIndex, sheetIndex };
    this.#elapsed = Math.max(this.#elapsed, this.#script.total);
    this.#mark = { places, progress: isMotionReduced() ? 1 : 0 };
    this.#flight = null;
    this.#freeCamera = isFlying ? this.#camera : camera;
    if (isFlying) {
      this.#flyTo(camera);
    }
    this.#wake();
  }

  skip(): void {
    if (this.#script != null && !this.#isFinished()) {
      const target = this.#script.steps.at(-1)?.camera;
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
    if (!this.#isFinished()) {
      this.#elapsed += filmSeconds(elapsed);
    }
    if (this.#flight != null) {
      const { camera, flight } = advancedFlight(this.#flight, elapsed, FLIGHT_IN_MILLISECONDS);
      this.#flight = flight;
      this.#freeCamera = camera;
    }
    if (this.#slide != null) {
      this.#slide = advancedSlide(this.#slide, elapsed);
    }
    if (this.#mark != null && this.#flight == null && this.#slide == null) {
      this.#mark = advancedMark(this.#mark, filmSeconds(elapsed));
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
      mark: this.#mark,
      script,
      step,
      time: this.#elapsed,
    });
    this.#drawLens();
    followText(this.#elements, script, this.#elapsed);
    showSheetPlace(this.#elements, {
      sheetCount: familyDocument.sheets.length,
      sheetIndex: this.shownSheetIndex,
    });
    if (!this.#isFinished() || this.#isMoving()) {
      this.#requestFrame();
    }
  }

  #drawLens(): void {
    const isResting = this.#isFinished() && !this.#isMoving();
    if (isResting && this.#pointer != null && this.#camera != null && this.#drawn != null) {
      drawReadingLens(this.#elements.canvas, {
        camera: this.#camera,
        point: this.#pointer,
        reading: this.#drawn,
        sharpness: this.#pace.sharpness,
      });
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

  #isFinished(): boolean {
    return this.stage === ReadingStage.FINISHED;
  }

  #isMoving(): boolean {
    return (
      this.#flight != null || this.#slide != null || (this.#mark != null && this.#mark.progress < 1)
    );
  }

  #placeOnSheet(point: Point): Point | null {
    const camera = this.#camera;
    const sheet = this.#shownSheet();
    if (camera == null || sheet == null) {
      return null;
    }
    const { clientWidth: screenWidth } = this.#elements.canvas;
    return pointOnSheet(point, { camera, offset: sheet.offset, screenWidth });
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
    const departure = { ...this.#drawn, freeCamera: this.#camera };
    const { canvas } = this.#elements;
    return startedSlide(canvas, { departure, earlier: this.#slide, sheetIndex, shownIndex });
  }

  #wake(): void {
    if (this.#request === 0 && this.#familyDocument != null) {
      this.#lastFrame = performance.now();
      this.#requestFrame();
    }
  }
}

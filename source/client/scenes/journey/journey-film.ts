import type { Point } from '#source/client/motion/curves';
import type { Camera, CameraFlight, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { CameraLimits } from '#source/client/scenes/camera/camera-gestures';
import type { FramePace } from '#source/client/scenes/camera/frame-pace';
import type { PlaceGroup } from '#source/client/scenes/journey/journey-places';
import type { JourneyCameras, JourneyScene } from '#source/client/scenes/journey/journey-types';
import { Store } from '#source/client/app/store';
import { isMotionReduced } from '#source/client/page/dom';
import { advancedFlight } from '#source/client/scenes/camera/camera-flight';
import { canvasSize } from '#source/client/scenes/camera/canvas-frame';
import { adjustedPace, filmSeconds } from '#source/client/scenes/camera/frame-pace';
import { framePlaces, journeyCameras } from '#source/client/scenes/journey/journey-cameras';
import { drawJourney } from '#source/client/scenes/journey/journey-drawing';
import { placeAt } from '#source/client/scenes/journey/journey-places';
import {
  areaPlaceIds,
  placeStory,
  storyAt,
  untoldStory,
} from '#source/client/scenes/journey/journey-story';
import { placeOf } from '#source/client/scenes/journey/map-geometry';

const FLIGHT_IN_MILLISECONDS = 1100;
const MILLISECONDS_PER_SECOND = 1000;
const STILL_TIME_BEFORE_END_IN_SECONDS = 0.5;
const TEXT_SLACK_IN_PIXELS = 24;

export class JourneyFilm {
  readonly #scene: JourneyScene;
  #camera: PlacedCamera | null = null;
  #cameras: JourneyCameras | null = null;
  #elapsed = 0;
  #flight: CameraFlight | null = null;
  #freeCamera: Camera | null = null;
  #groups: ReadonlyArray<PlaceGroup> = [];
  #lastFrame: number | null = null;
  #pace: FramePace = { sharpness: 2, slowFrameCount: 0 };
  #stage: JourneyStage | null = null;
  #stillTimer: ReturnType<typeof setTimeout> | undefined = undefined;
  #textHeight = 0;

  readonly story = new Store(untoldStory);

  constructor(scene: JourneyScene) {
    this.#scene = scene;
  }

  get camera(): PlacedCamera | null {
    return this.#camera;
  }

  get #hasArrived(): boolean {
    return this.story.current().isArrived;
  }

  get scene(): JourneyScene {
    return this.#scene;
  }

  advance(now: number): void {
    if (isMotionReduced()) {
      return;
    }
    const elapsed = now - (this.#lastFrame ?? now);
    this.#lastFrame = now;
    this.#elapsed += filmSeconds(elapsed);
    this.#pace = adjustedPace(this.#pace, elapsed);
    if (this.#flight != null) {
      const { camera, flight } = advancedFlight(this.#flight, elapsed, FLIGHT_IN_MILLISECONDS);
      this.#flight = flight;
      this.#freeCamera = camera;
    }
    this.#show();
  }

  choosePlace(placeId: string): void {
    clearTimeout(this.#stillTimer);
    this.#elapsed = Math.max(this.#elapsed, this.#scene.total);
    this.story.change(placeStory(this.#scene, this.story.current(), placeId));
    const cameras = this.#currentCameras();
    if (cameras == null) {
      return;
    }
    const narrowest = placeOf(placeId).area == null ? 1.4 : 9;
    const placeIds = [placeId, ...areaPlaceIds(this.#scene, placeId)];
    this.#flyTo(framePlaces(placeIds, cameras.usable, { narrowest }));
  }

  close(): void {
    clearTimeout(this.#stillTimer);
    this.#stage = null;
  }

  leavePlace(): void {
    this.#clearPlace();
    const cameras = this.#currentCameras();
    if (cameras != null) {
      this.#flyTo(cameras.final);
    }
  }

  limits(): CameraLimits | null {
    const cameras = this.#currentCameras();
    return cameras == null
      ? null
      : {
          box: [-75, -62, 12, 48],
          maximumWidth: Math.max(cameras.final.width * 1.3, 60),
          minimumWidth: 0.25,
        };
  }

  measure(): void {
    this.#showStill();
  }

  moveTo(camera: Camera): void {
    if (this.#hasArrived) {
      if (this.#camera != null) {
        this.#camera = { ...camera, middle: this.#camera.middle };
      }
      this.#flight = null;
      this.#freeCamera = camera;
      this.#showStill();
    }
  }

  open(stage: JourneyStage): void {
    this.#stage = stage;
    this.#rewind();
  }

  placeAt(point: Point): string | null {
    return this.#hasArrived ? placeAt(this.#groups, point) : null;
  }

  restart(): void {
    const isResting = this.#hasArrived && this.story.current().chosenPlaceId == null;
    if (isResting && !isMotionReduced()) {
      this.skip();
      this.story.change(untoldStory);
    }
  }

  skip(): void {
    if (this.#hasArrived && this.#scene.stops.length > 0) {
      this.#clearPlace();
      this.#rewind();
      if (isMotionReduced()) {
        this.#showStop(0);
      }
      return;
    }
    if (isMotionReduced()) {
      this.#rewind();
      return;
    }
    this.#elapsed = Math.max(this.#elapsed, this.#scene.pullBackTime);
    this.#flight = null;
    this.#freeCamera = null;
  }

  #clearPlace(): void {
    this.story.change({ ...this.story.current(), chosenPlaceId: null });
  }

  #currentCameras(): JourneyCameras | null {
    if (this.#stage == null) {
      return null;
    }
    const screen = canvasSize(this.#stage.canvas);
    const known = this.#cameras;
    if (known?.screen.height === screen.height && known.screen.width === screen.width) {
      return known;
    }
    this.#cameras = journeyCameras(this.#scene, screen, this.#textHeight);
    return this.#cameras;
  }

  #flyTo(to: Camera): void {
    if (this.#camera != null) {
      this.#flight = { from: this.#camera, progress: 0, to };
    }
    if (isMotionReduced()) {
      this.#flight = null;
      this.#freeCamera = to;
      this.#showStill();
    }
  }

  #rewind(): void {
    clearTimeout(this.#stillTimer);
    this.#elapsed = isMotionReduced() ? this.#scene.total : 0;
    this.#flight = null;
    this.#freeCamera = null;
    this.#showStill();
  }

  #show(): void {
    const cameras = this.#currentCameras();
    if (this.#stage == null || cameras == null) {
      return;
    }
    const { canvas, textHeight } = this.#stage;
    const { camera, groups } = drawJourney(canvas, {
      cameras,
      chosenPlaceId: this.story.current().chosenPlaceId,
      freeCamera: this.#freeCamera,
      scene: this.#scene,
      sharpness: this.#pace.sharpness,
      time: this.#elapsed,
    });
    this.#camera = camera;
    this.#groups = groups;
    const height = textHeight();
    if (Math.abs(height - this.#textHeight) > TEXT_SLACK_IN_PIXELS) {
      this.#textHeight = height;
      this.#cameras = null;
    }
    this.story.change(storyAt(this.#scene, this.story.current(), this.#elapsed));
  }

  #showStill(): void {
    if (isMotionReduced()) {
      this.#show();
    }
  }

  #showStop(index: number): void {
    const stop = this.#scene.stops[index];
    if (stop == null) {
      this.#rewind();
      return;
    }
    this.#elapsed = stop.endTime - STILL_TIME_BEFORE_END_IN_SECONDS;
    this.#showStill();
    this.#stillTimer = setTimeout(
      () => this.#showStop(index + 1),
      (stop.endTime - stop.startTime) * MILLISECONDS_PER_SECOND,
    );
  }
}

export type JourneyStage = { canvas: HTMLCanvasElement; textHeight: () => number };

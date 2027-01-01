import type { Point } from '#source/client/motion/curves';
import type { Camera, CameraFlight, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { CameraLimits } from '#source/client/scenes/camera/camera-gestures';
import type { FramePace } from '#source/client/scenes/camera/frame-pace';
import type { JourneyElements } from '#source/client/scenes/journey/journey-page';
import type { PlaceGroup } from '#source/client/scenes/journey/journey-places';
import type { JourneyCameras, JourneyScene } from '#source/client/scenes/journey/journey-types';
import { isMotionReduced } from '#source/client/page/dom';
import { advancedFlight } from '#source/client/scenes/camera/camera-flight';
import { canvasSize } from '#source/client/scenes/camera/canvas-frame';
import { adjustedPace, filmSeconds } from '#source/client/scenes/camera/frame-pace';
import { framePlaces, journeyCameras } from '#source/client/scenes/journey/journey-cameras';
import { drawJourney } from '#source/client/scenes/journey/journey-drawing';
import {
  areaPlaceIds,
  markChosenPlace,
  narrateJourney,
  writePlace,
} from '#source/client/scenes/journey/journey-page';
import { placeAt } from '#source/client/scenes/journey/journey-places';
import { placeOf } from '#source/client/scenes/journey/map-geometry';

const FLIGHT_IN_MILLISECONDS = 1100;
const MILLISECONDS_PER_SECOND = 1000;
const STILL_TIME_BEFORE_END_IN_SECONDS = 0.5;
const TEXT_SLACK_IN_PIXELS = 24;

export class JourneyFilm {
  readonly #elements: JourneyElements;
  #camera: PlacedCamera | null = null;
  #cameras: JourneyCameras | null = null;
  #chosenPlaceId: string | null = null;
  #elapsed = 0;
  #flight: CameraFlight | null = null;
  #freeCamera: Camera | null = null;
  #groups: ReadonlyArray<PlaceGroup> = [];
  #lastFrame = 0;
  #pace: FramePace = { sharpness: 2, slowFrameCount: 0 };
  #request = 0;
  #scene: JourneyScene | null = null;
  #stillTimer: ReturnType<typeof setTimeout> | undefined = undefined;
  #textHeight = 0;

  constructor(elements: JourneyElements) {
    this.#elements = elements;
  }

  get camera(): PlacedCamera | null {
    return this.#camera;
  }

  get hasArrived(): boolean {
    return this.#scene != null && this.#elements.viewer.classList.contains('arrived');
  }

  get isOpen(): boolean {
    return this.#scene != null;
  }

  get isResting(): boolean {
    return this.hasArrived && this.#chosenPlaceId == null && !isMotionReduced();
  }

  choosePlace(placeId: string): void {
    const scene = this.#scene;
    if (scene == null) {
      return;
    }
    clearTimeout(this.#stillTimer);
    this.#elapsed = Math.max(this.#elapsed, scene.total);
    this.#chosenPlaceId = placeId;
    markChosenPlace(this.#elements, placeId);
    writePlace(this.#elements, scene, placeId);
    const { usable } = this.#currentCameras(scene);
    const narrowest = placeOf(placeId).area == null ? 1.4 : 9;
    this.#flyTo(framePlaces([placeId, ...areaPlaceIds(scene, placeId)], usable, { narrowest }));
  }

  close(): void {
    cancelAnimationFrame(this.#request);
    clearTimeout(this.#stillTimer);
    this.#scene = null;
  }

  leavePlace(): void {
    this.#clearPlace();
    if (this.#scene != null) {
      this.#flyTo(this.#currentCameras(this.#scene).final);
    }
  }

  limits(): CameraLimits | null {
    if (this.#scene == null) {
      return null;
    }
    const { final } = this.#currentCameras(this.#scene);
    return {
      box: [-75, -62, 12, 48],
      maximumWidth: Math.max(final.width * 1.3, 60),
      minimumWidth: 0.25,
    };
  }

  measure(): void {
    this.#showStill();
  }

  moveTo(camera: Camera): void {
    if (this.hasArrived) {
      if (this.#camera != null) {
        this.#camera = { ...camera, middle: this.#camera.middle };
      }
      this.#flight = null;
      this.#freeCamera = camera;
      this.#showStill();
    }
  }

  open(scene: JourneyScene): void {
    cancelAnimationFrame(this.#request);
    this.#cameras = null;
    this.#chosenPlaceId = null;
    this.#scene = scene;
    this.#rewind(scene);
    if (!isMotionReduced()) {
      this.#lastFrame = performance.now();
      this.#requestFrame();
    }
  }

  placeAt(point: Point): string | null {
    return this.hasArrived ? placeAt(this.#groups, point) : null;
  }

  skip(): void {
    const scene = this.#scene;
    if (scene == null) {
      return;
    }
    if (this.hasArrived && scene.stops.length > 0) {
      this.#clearPlace();
      this.#rewind(scene);
      if (isMotionReduced()) {
        this.#showStop(scene, 0);
      }
      return;
    }
    if (isMotionReduced()) {
      this.#rewind(scene);
      return;
    }
    this.#elapsed = Math.max(this.#elapsed, scene.pullBackTime);
    this.#flight = null;
    this.#freeCamera = null;
  }

  #clearPlace(): void {
    this.#chosenPlaceId = null;
    markChosenPlace(this.#elements, null);
  }

  #currentCameras(scene: JourneyScene): JourneyCameras {
    const screen = canvasSize(this.#elements.canvas);
    const known = this.#cameras;
    if (known?.screen.height === screen.height && known.screen.width === screen.width) {
      return known;
    }
    this.#cameras = journeyCameras(scene, screen, this.#textHeight);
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

  #requestFrame(): void {
    this.#request = requestAnimationFrame((now) => this.#run(now));
  }

  #rewind(scene: JourneyScene): void {
    clearTimeout(this.#stillTimer);
    this.#elapsed = isMotionReduced() ? scene.total : 0;
    this.#flight = null;
    this.#freeCamera = null;
    this.#showStill();
  }

  #run(now: number): void {
    if (this.#scene == null) {
      return;
    }
    const elapsed = now - this.#lastFrame;
    this.#lastFrame = now;
    this.#elapsed += filmSeconds(elapsed);
    this.#pace = adjustedPace(this.#pace, elapsed);
    if (this.#flight != null) {
      const { camera, flight } = advancedFlight(this.#flight, elapsed, FLIGHT_IN_MILLISECONDS);
      this.#flight = flight;
      this.#freeCamera = camera;
    }
    this.#show(this.#scene);
    this.#requestFrame();
  }

  #show(scene: JourneyScene): void {
    const { camera, groups } = drawJourney(this.#elements.canvas, {
      cameras: this.#currentCameras(scene),
      chosenPlaceId: this.#chosenPlaceId,
      freeCamera: this.#freeCamera,
      scene,
      sharpness: this.#pace.sharpness,
      time: this.#elapsed,
    });
    this.#camera = camera;
    this.#groups = groups;
    const textHeight = this.#elements.text.offsetHeight;
    if (Math.abs(textHeight - this.#textHeight) > TEXT_SLACK_IN_PIXELS) {
      this.#textHeight = textHeight;
      this.#cameras = null;
    }
    narrateJourney(this.#elements, {
      chosenPlaceId: this.#chosenPlaceId,
      scene,
      time: this.#elapsed,
    });
  }

  #showStill(): void {
    if (isMotionReduced() && this.#scene != null) {
      this.#show(this.#scene);
    }
  }
  #showStop(scene: JourneyScene, index: number): void {
    const stop = scene.stops[index];
    if (stop == null) {
      this.#rewind(scene);
      return;
    }
    this.#elapsed = stop.endTime - STILL_TIME_BEFORE_END_IN_SECONDS;
    this.#showStill();
    this.#stillTimer = setTimeout(
      () => this.#showStop(scene, index + 1),
      (stop.endTime - stop.startTime) * MILLISECONDS_PER_SECOND,
    );
  }
}

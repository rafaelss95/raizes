import type { Point } from '#source/client/motion/curves';
import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import type { CanvasFrame } from '#source/client/scenes/camera/canvas-frame';
import type { SceneSide } from '#source/client/scenes/opening/night-colors';

export type JourneyCameras = {
  final: Camera;
  middle: number;
  screen: ScreenSize;
  stops: ReadonlyArray<StopCameras>;
  usable: ScreenSize;
};

export type JourneyEnding = { sentence: string; title: string };

export type JourneyMeeting = { isKnown: boolean; sides: ReadonlyArray<MeetingSide> };

export type JourneyPainting = {
  camera: Camera;
  chosenPlaceId: string | null;
  ending: number;
  frame: CanvasFrame;
  isFree: boolean;
  middle: number;
  placed: (point: Point) => Point;
  scene: JourneyScene;
  stop: JourneyStop | null;
  time: number;
  zoom: number;
};

export type JourneyScene = {
  ending: JourneyEnding;
  id: string;
  isPlaceKnown: boolean;
  joinedTo: ReadonlyMap<string, string>;
  onMap: PeopleByPlace;
  places: PeopleByPlace;
  pullBackTime: number;
  sides: ReadonlyMap<string, SceneSide>;
  stops: ReadonlyArray<JourneyStop>;
  total: number;
};

export type JourneyStop = PlannedStop & StopTimes;

export type MeetingSide = { id: string; originIds: ReadonlyArray<string> };

export type PeopleByPlace = ReadonlyMap<string, ReadonlyArray<string>>;

export type PlannedStop = {
  destinationId: string | null;
  isAlreadyThere: boolean;
  meeting: JourneyMeeting | null;
  placeId: string | null;
  sentence: string;
  sourceIds: ReadonlyArray<string>;
  title: string;
};

export type StopCameras = { arrival: Camera; departure: Camera };

export type StopTimes = {
  arrivalTime: number;
  departureTime: number;
  endTime: number;
  startTime: number;
};

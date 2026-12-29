import type { Point } from '#source/client/motion/curves';
import type {
  JourneyMeeting,
  JourneyPainting,
  JourneyStop,
  MeetingSide,
} from '#source/client/scenes/journey/journey-types';
import type { Curve } from '#source/client/scenes/journey/map-geometry';
import { branchesOf, branchName } from '#source/client/family/branches';
import { personOf } from '#source/client/family/family-store';
import { firstName, initials, splitName } from '#source/client/family/names';
import { clamp, easeOut, easeOutBack, smoothStep } from '#source/client/motion/easing';
import {
  fillCircle,
  traceCircle,
  traceRoundedLine,
} from '#source/client/scenes/camera/canvas-frame';
import {
  boldSerifFont,
  LABEL_COLOR,
  outlinedText,
  sansFont,
} from '#source/client/scenes/camera/canvas-text';
import { strokeTwice } from '#source/client/scenes/journey/journey-paths';
import { originPlaceId, originPlaceIds } from '#source/client/scenes/journey/journey-people';
import { curveBetween, placePoint, pointOnCurve } from '#source/client/scenes/journey/map-geometry';
import { drawGlow } from '#source/client/scenes/opening/glow';
import { nightColors } from '#source/client/scenes/opening/night-colors';
import { joinedText } from '#source/client/texts/journey-texts';

const FACE_RADIUS_IN_PIXELS = 33;
const LIFT_IN_PIXELS = 44;
const LOOSE_STEP_COUNT = 30;
const MAP_STEP_COUNT = 40;
const waveDelays = [0, 0.35] as const;

export function drawEncounter(
  painting: JourneyPainting,
  stop: JourneyStop,
  meeting: JourneyMeeting,
): void {
  const { context, height, width } = painting.frame;
  const encounter = encounterAt(painting, stop);
  const faces = meeting.sides.map((side, index) =>
    encounterFace(painting, encounter, { index, side }),
  );
  context.globalAlpha = encounter.moved * encounter.fade * 0.5;
  context.fillStyle = '#0c1714';
  context.fillRect(0, 0, width, height);
  context.globalAlpha = 1;
  for (const face of faces) {
    drawTrail(painting, encounter, face);
  }
  drawUnion(painting, encounter, stop);
  const notes = sideNotes(meeting.sides);
  for (const [index, face] of faces.entries()) {
    drawEncounterFace(painting, encounter, { ...face, note: notes[index] ?? '' });
  }
}

function sideNotes(sides: ReadonlyArray<MeetingSide>): ReadonlyArray<string> {
  const branches = sides.map(({ id }) =>
    joinedText((branchesOf(id) ?? []).map((branch) => branchName(branch))),
  );
  const areDistinct =
    branches.every((text) => text.length > 0) && new Set(branches).size === branches.length;
  return areDistinct ? branches : sides.map(({ id }) => splitName(personOf(id)).surname);
}

function averagePoint(points: ReadonlyArray<Point>): Point {
  const sum = { x: 0, y: 0 };
  for (const { x, y } of points) {
    sum.x += x;
    sum.y += y;
  }
  return { x: sum.x / points.length, y: sum.y / points.length };
}

function drawEncounterFace(painting: JourneyPainting, encounter: Encounter, face: NotedFace): void {
  const { frame } = painting;
  const { context, width } = frame;
  const radius = FACE_RADIUS_IN_PIXELS * (0.72 + 0.28 * encounter.moved) * encounter.growth;
  if (radius <= 0) {
    return;
  }
  const { x, y } = facePoint(painting, encounter, face);
  context.globalAlpha = encounter.appearance * encounter.fade;
  fillCircle(frame, { radius, x, y }, nightColors.night);
  context.lineWidth = 2;
  context.strokeStyle = face.color;
  context.stroke();
  context.fillStyle = face.color;
  context.font = boldSerifFont(radius * 0.72);
  context.textAlign = 'center';
  context.fillText(initials(personOf(face.id).name), x, y + radius * 0.05);
  drawFaceText(painting, encounter, {
    color: LABEL_COLOR,
    direction: face.direction,
    font: boldSerifFont(clamp(width * 0.043, 15, 19)),
    opacity: encounter.appearance,
    text: firstName(face.id),
    x,
    y: y + radius + 19,
  });
  if (face.note.length > 0) {
    drawFaceText(painting, encounter, {
      color: face.color,
      direction: face.direction,
      font: sansFont(13),
      opacity: clamp((encounter.together - 0.35) / 0.4),
      text: face.note,
      x,
      y: y + radius + 40,
    });
  }
  context.globalAlpha = 1;
}

function drawFaceText(
  { frame }: JourneyPainting,
  { center, fade, together }: Encounter,
  { color, direction, font, opacity, text, x, y }: FaceText,
): void {
  const { context, width } = frame;
  context.font = font;
  context.lineJoin = 'round';
  context.globalAlpha = opacity * fade;
  const halfWidth = context.measureText(text).width / 2;
  const beside = center.x + direction * (9 + halfWidth);
  const looseX = beside + (x - beside) * (1 - smoothStep(together * 1.4));
  const boundedX = clamp(looseX, halfWidth + 8, width - halfWidth - 8);
  outlinedText(frame, { color, font, text, x: boundedX, y });
}

function curvePoints(stepCount: number, pointAt: (share: number) => Point): ReadonlyArray<Point> {
  return [...Array.from({ length: stepCount + 1 }).keys()].map((index) =>
    pointAt(index / stepCount),
  );
}

function drawTrail(painting: JourneyPainting, encounter: Encounter, face: EncounterFace): void {
  const { context } = painting.frame;
  const { fade, moved, target } = encounter;
  if (moved === 0 || !face.hasPlace) {
    return;
  }
  context.beginPath();
  if (target == null) {
    const points = curvePoints(LOOSE_STEP_COUNT, (share) => {
      const { x, y } = pointOnCurve(face.route, moved * share);
      return { x, y: y - LIFT_IN_PIXELS * (1 - moved) * share };
    });
    traceRoundedLine(painting.frame, points);
  }
  for (const path of face.paths) {
    const points = curvePoints(MAP_STEP_COUNT, (share) =>
      painting.placed(pointOnCurve(path, moved * share)),
    );
    traceRoundedLine(painting.frame, points);
  }
  const strength = target == null ? fade : 1;
  strokeTwice(painting, {
    color: face.color,
    opacity: 0.95 * strength,
    softOpacity: 0.2 * strength,
    softWidth: 8,
    width: 2.4,
  });
}

function drawUnion(
  { frame, time }: JourneyPainting,
  encounter: Encounter,
  stop: JourneyStop,
): void {
  const { context } = frame;
  const { center, fade, together } = encounter;
  if (together <= 0) {
    return;
  }
  context.globalCompositeOperation = 'lighter';
  drawGlow(frame, {
    ...center,
    size: 130 + 230 * easeOut(together),
    strength: fade * (0.95 - 0.45 * together),
  });
  context.globalCompositeOperation = 'source-over';
  for (const delay of waveDelays) {
    const wave = (time - stop.arrivalTime - 0.25 - delay) / 1.5;
    if (wave <= 0 || wave >= 1) {
      continue;
    }
    context.globalAlpha = (1 - wave) * 0.75 * fade;
    context.lineWidth = 2;
    context.strokeStyle = nightColors.light;
    traceCircle(frame, { ...center, radius: FACE_RADIUS_IN_PIXELS + easeOut(wave) * 130 });
    context.stroke();
  }
  context.globalAlpha = 1;
}

function encounterAt(
  { frame, middle, placed, time }: JourneyPainting,
  stop: JourneyStop,
): Encounter {
  const { width } = frame;
  const { arrivalTime, departureTime, endTime, placeId, startTime } = stop;
  const target = placeId == null ? null : placed(placePoint(placeId));
  const height = target == null ? middle - 6 : target.y - FACE_RADIUS_IN_PIXELS - 68;
  return {
    appearance: clamp((time - startTime - 0.5) / 0.4),
    center: {
      x: target == null ? width / 2 : clamp(target.x, 110, width - 110),
      y: Math.max(FACE_RADIUS_IN_PIXELS + 64, height),
    },
    fade: 1 - smoothStep((time - endTime + 0.5) / 0.5),
    growth: easeOutBack((time - startTime - 0.5) / 0.6),
    moved: smoothStep((time - departureTime) / (arrivalTime - departureTime)),
    placeId,
    target,
    together: clamp((time - arrivalTime) / 0.9),
  };
}

function encounterFace(
  { frame, placed }: JourneyPainting,
  { center, placeId, together }: Encounter,
  { index, side: { id, originIds } }: IndexedSide,
): EncounterFace {
  const { width } = frame;
  const direction = index === 0 ? -1 : 1;
  const apart = Math.min(84, width * 0.215);
  const reach = apart + (FACE_RADIUS_IN_PIXELS - 3 - apart) * smoothStep(together);
  const end = { x: center.x + direction * reach, y: center.y };
  const hasPlace = originIds.length > 0;
  const start = hasPlace
    ? averagePoint(originIds.map((originId) => placed(placePoint(originPlaceId(originId)))))
    : { x: width / 2 + direction * (width / 2 + 60), y: center.y };
  const control = { x: (start.x + end.x) / 2 + direction * 46, y: (start.y + end.y) / 2 };
  return {
    color: index === 0 ? nightColors.father : nightColors.mother,
    direction,
    hasPlace,
    id,
    paths:
      placeId == null
        ? []
        : originPlaceIds(originIds).map((source) =>
            curveBetween(placePoint(source), placePoint(placeId)),
          ),
    route: { control, end, start },
  };
}

function facePoint(
  { placed }: JourneyPainting,
  { moved, target }: Encounter,
  { paths, route }: EncounterFace,
): Point {
  const lift = LIFT_IN_PIXELS * (1 - moved);
  const heads = paths.map((path) => placed(pointOnCurve(path, moved)));
  if (target == null || heads.length === 0) {
    const { x, y } = pointOnCurve(route, moved);
    return { x, y: y - lift };
  }
  const head = averagePoint(heads);
  return {
    x: head.x + (route.end.x - target.x) * moved,
    y: head.y + (route.end.y - target.y) * moved - lift,
  };
}

type Encounter = {
  appearance: number;
  center: Point;
  fade: number;
  growth: number;
  moved: number;
  placeId: string | null;
  target: Point | null;
  together: number;
};

type EncounterFace = {
  color: string;
  direction: number;
  hasPlace: boolean;
  id: string;
  paths: ReadonlyArray<Curve>;
  route: Curve;
};

type FaceText = {
  color: string;
  direction: number;
  font: string;
  opacity: number;
  text: string;
  x: number;
  y: number;
};

type IndexedSide = { index: number; side: MeetingSide };

type Note = { note: string };

type NotedFace = EncounterFace & Note;

import type { Point } from '#source/client/motion/curves';
import type { JourneyPainting } from '#source/client/scenes/journey/journey-types';
import { clamp, easeOutBack } from '#source/client/motion/easing';
import { fillCircle } from '#source/client/scenes/camera/canvas-frame';
import { boldSerifFont, outlinedText } from '#source/client/scenes/camera/canvas-text';
import { originPlaceId } from '#source/client/scenes/journey/journey-people';
import { placeOf, placePoint } from '#source/client/scenes/journey/map-geometry';
import { nightColors } from '#source/client/scenes/opening/night-colors';
import { placeGroupText } from '#source/client/texts/journey-texts';
import { least } from '#source/domain/extremes';

const CHOSEN_COLOR = '#fff3d6';
const GROUP_REACH_IN_PIXELS = 15;
const NAME_HEIGHT_IN_PIXELS = 18;
const TAP_REACH_IN_PIXELS = 40;

export function drawPlaces(painting: JourneyPainting): ReadonlyArray<PlaceGroup> {
  const groups = placeGroups(painting);
  const taken: TakenSpace[] = [];
  for (const group of groups) {
    drawPin(painting, group);
    const space = drawGroupName(painting, group, taken);
    if (space != null) {
      taken.push(space);
    }
  }
  return groups;
}

export function placeAt(groups: ReadonlyArray<PlaceGroup>, point: Point): string | null {
  const [nearest] = groups
    .map(({ placeId, x, y }) => ({ distance: Math.hypot(x - point.x, y + 8 - point.y), placeId }))
    .toSorted((one, other) => one.distance - other.distance);
  return nearest != null && nearest.distance < TAP_REACH_IN_PIXELS ? nearest.placeId : null;
}

function appearanceTime({ scene }: JourneyPainting, placeId: string): number {
  const times = scene.stops.flatMap((stop) => {
    const isSource = stop.sourceIds.some((id) => originPlaceId(id) === placeId);
    if (!isSource && stop.placeId !== placeId) {
      return [];
    }
    const isStart = isSource || stop.destinationId == null;
    return [isStart ? stop.startTime + 0.5 : stop.arrivalTime - 0.2];
  });
  return times.length === 0 ? scene.pullBackTime + 0.6 : least(times);
}

function drawGroupName(
  { chosenPlaceId, frame, scene }: JourneyPainting,
  group: PlaceGroup,
  taken: ReadonlyArray<TakenSpace>,
): TakenSpace | null {
  const { context, width } = frame;
  const { area, name } = placeOf(group.placeId);
  const isChosen = isGroupChosen(group, chosenPlaceId, scene.joinedTo);
  const text = placeGroupText(name, group.otherPlaceIds.length > 0);
  const font = boldSerifFont(isChosen ? 16 : 14.5);
  context.font = font;
  context.lineJoin = 'round';
  const halfWidth = context.measureText(text).width / 2;
  const space = {
    halfWidth,
    x: clamp(group.x, halfWidth + 8, width - halfWidth - 8),
    y: group.y + (area == null ? 19 : 0),
  };
  const isOutside = group.x < -20 || group.x > width + 20;
  if (isOutside || (!isChosen && taken.some((other) => isOverlapping(other, space)))) {
    return null;
  }
  context.globalAlpha = clamp(group.appearance);
  outlinedText(frame, { font, text, x: space.x, y: space.y });
  context.globalAlpha = 1;
  return space;
}

function drawPin({ chosenPlaceId, frame, scene }: JourneyPainting, group: PlaceGroup): void {
  const { context } = frame;
  const { appearance, placeId, x, y } = group;
  if (placeOf(placeId).area != null) {
    return;
  }
  const isChosen = isGroupChosen(group, chosenPlaceId, scene.joinedTo);
  context.globalAlpha = 0.25;
  fillCircle(frame, { radius: (isChosen ? 15 : 10) * appearance, x, y }, nightColors.light);
  context.globalAlpha = 1;
  fillCircle(frame, { radius: 5 * appearance, x, y }, isChosen ? CHOSEN_COLOR : nightColors.light);
}

function isGroupChosen(
  { otherPlaceIds, placeId }: PlaceGroup,
  chosenPlaceId: string | null,
  joinedTo: ReadonlyMap<string, string>,
): boolean {
  return (
    chosenPlaceId != null &&
    [placeId, ...otherPlaceIds].some(
      (id) => id === chosenPlaceId || joinedTo.get(chosenPlaceId) === id,
    )
  );
}

function isOverlapping(first: TakenSpace, second: TakenSpace): boolean {
  return (
    Math.abs(first.x - second.x) < first.halfWidth + second.halfWidth + 4 &&
    Math.abs(first.y - second.y) < NAME_HEIGHT_IN_PIXELS
  );
}

function placeGroups(painting: JourneyPainting): ReadonlyArray<PlaceGroup> {
  const { placed, scene, time } = painting;
  const visible = [...scene.onMap]
    .flatMap(([placeId, people]) => {
      const appearsAt = appearanceTime(painting, placeId);
      return time > appearsAt ? [{ appearsAt, people, placeId }] : [];
    })
    .toSorted(
      (one, other) =>
        Number(other.people.includes(scene.id)) - Number(one.people.includes(scene.id)) ||
        other.people.length - one.people.length,
    );
  const groups: PlaceGroup[] = [];
  for (const { appearsAt, placeId } of visible) {
    const { x, y } = placed(placePoint(placeId));
    const group = groups.find(
      (known) => Math.hypot(known.x - x, known.y - y) < GROUP_REACH_IN_PIXELS,
    );
    if (group == null) {
      const appearance = easeOutBack((time - appearsAt) / 0.6);
      groups.push({ appearance, otherPlaceIds: [], placeId, x, y });
    } else {
      group.otherPlaceIds.push(placeId);
    }
  }
  return groups;
}

export type PlaceGroup = {
  appearance: number;
  otherPlaceIds: string[];
  placeId: string;
  x: number;
  y: number;
};

type TakenSpace = { halfWidth: number; x: number; y: number };

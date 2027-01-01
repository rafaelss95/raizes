import type { Camera, CameraView, Size } from '#source/client/scenes/tree-3d/camera';
import type { Tree3D, TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import { clamp, easeOutBack } from '#source/client/motion/easing';
import { HALF_VIEW_TANGENT, onScreen, wholeDistance } from '#source/client/scenes/tree-3d/camera';
import { flexibilityAt } from '#source/client/scenes/tree-3d/tree-leaves';
import { windAt } from '#source/client/scenes/tree-3d/tree-lights';
import { distanceBetween } from '#source/client/scenes/tree-3d/vectors';

export const FACE_IN_PIXELS = 124;
const NEAREST_DEPTH = 0.3;
const SMALLEST_NAME_SCALE = 11.5 / 34;

export function personSpots(scene: NamedScene): ReadonlyArray<PersonSpot> {
  const { camera, hiddenIds, screen, tree, view } = scene;
  const cameraDistance = distanceBetween(view.eye, camera.target);
  const fullDistance = wholeDistance(tree, screen);
  const detail = clamp((fullDistance * 0.8 - cameraDistance) / (fullDistance * 0.38));
  return tree.people
    .flatMap((person) => {
      const spot = hiddenIds.has(person.id)
        ? null
        : spotOf(person, { ...scene, cameraDistance, detail });
      return spot == null ? [] : [spot];
    })
    .toSorted((one, other) => other.depth - one.depth);
}

export function shownNames(
  spots: ReadonlyArray<PersonSpot>,
  halfNameWidth: (person: TreePerson) => number,
): ReadonlyMap<string, NamePlace> {
  const visible = spots
    .filter(({ strength }) => strength > 0.2)
    .toReversed()
    .toSorted((one, other) => Number(other.isChosen) - Number(one.isChosen));
  const occupied = visible.map(({ person, radius, x, y }) => ({
    bottom: y + radius * 0.8,
    id: person.id,
    left: x - radius * 0.8,
    right: x + radius * 0.8,
    top: y - radius * 0.8,
  }));
  const names = new Map<string, NamePlace>();
  for (const { isChosen, person, size, x, y } of visible) {
    const scale = Math.max(size / FACE_IN_PIXELS, SMALLEST_NAME_SCALE);
    const half = halfNameWidth(person) * scale;
    const middle = y + (62 * size) / FACE_IN_PIXELS + 21 * scale;
    const box = {
      bottom: middle + 14 * scale,
      id: '',
      left: x - half,
      right: x + half,
      top: middle - 13 * scale,
    };
    const isShown =
      isChosen || !occupied.some((other) => other.id !== person.id && isCrossing(box, other));
    if (isShown) {
      occupied.push(box);
    }
    names.set(person.id, { isShown, middle, scale });
  }
  return names;
}

function edgeFading(y: number, { chosen, screen }: NamedScene): number {
  const top = clamp((y - 62) / 26);
  return chosen == null ? top : top * clamp((screen.height - 176 - y) / 26);
}

function faceSize(
  { isSmaller }: TreePerson,
  depth: number,
  { isChosen, screen }: FaceSetting,
): number {
  const focus = screen.height / (2 * HALF_VIEW_TANGENT);
  const size = clamp((focus * (isSmaller ? 0.4 : 0.56)) / depth, isSmaller ? 15 : 24, 92);
  return size * (isChosen ? 1.16 : 1);
}

function isCrossing(first: Box, second: Box): boolean {
  return (
    first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top
  );
}

function nearChosenFading(person: TreePerson, chosen: TreePerson | null): number {
  if (chosen == null) {
    return 1;
  }
  if (distanceBetween(person.position, chosen.position) < 1.7) {
    return 0.85;
  }
  return person.isSmaller ? 0 : 0.28;
}

function spotOf(person: TreePerson, scene: MeasuredScene): PersonSpot | null {
  const { chosen, clock, growth, screen, view } = scene;
  const { position, time } = person;
  const point = windAt(position, flexibilityAt(position), clock);
  const { depth, x, y } = onScreen(view.projection, point, screen);
  if (depth <= NEAREST_DEPTH) {
    return null;
  }
  const isChosen = chosen === person;
  const size = faceSize(person, depth, { isChosen, screen });
  const progress = clamp((growth - time - 0.1) / 0.6);
  const visibility = isChosen ? 1 : visibilityOf(person, depth, scene) * edgeFading(y, scene);
  return {
    depth,
    isChosen,
    person,
    radius: size * 0.55,
    size,
    strength: easeOutBack(progress) * visibility,
    x,
    y,
  };
}

function visibilityOf(
  person: TreePerson,
  depth: number,
  { cameraDistance, chosen, detail, tree }: MeasuredScene,
): number {
  const behind = clamp((depth - cameraDistance) / (tree.canopyRadius * 1.1), -1, 1);
  return (
    (person.isSmaller ? detail : 1) *
    (1 - 0.7 * Math.max(0, behind)) *
    nearChosenFading(person, chosen)
  );
}

type Box = { bottom: number; id: string; left: number; right: number; top: number };

type FaceSetting = { isChosen: boolean; screen: Size };

type MeasuredScene = NamedScene & Measures;

type Measures = { cameraDistance: number; detail: number };

export type NamePlace = { isShown: boolean; middle: number; scale: number };

type NamedScene = {
  camera: Camera;
  chosen: TreePerson | null;
  clock: number;
  growth: number;
  hiddenIds: ReadonlySet<string>;
  screen: Size;
  tree: Tree3D;
  view: CameraView;
};

export type PersonSpot = {
  depth: number;
  isChosen: boolean;
  person: TreePerson;
  radius: number;
  size: number;
  strength: number;
  x: number;
  y: number;
};

import type { Point } from '#source/client/motion/curves';
import type { WrittenLetter } from '#source/client/scenes/print-tree/letter-outlines';
import type { PrintPlace, PrintShape } from '#source/client/scenes/print-tree/print-types';
import { UNITS_PER_EM } from '#source/client/scenes/print-tree/letter-outlines';
import { shapePath } from '#source/client/scenes/print-tree/shape-path';

const AXIS_COUNT = 2;
const COMMAND_PATTERN = /(?<command>[A-Za-z])(?<numbers>[^A-Za-z]*)/gu;
const STRIP_IN_MILLIMETERS = 6;
const knownBoxes = new WeakMap<PrintShape, DrawnBox>();
const knownOutlines = new WeakMap<WrittenLetter['commands'], DrawnBox>();
const plainPlace: PrintPlace = { scale: 1, x: 0, y: 0 };

export function boxOf(shape: PrintShape): DrawnBox {
  const known = knownBoxes.get(shape);
  if (known != null) {
    return known;
  }
  const { letters = [], place = plainPlace } = shape;
  const isStraight = letters.length > 0 && letters.every(({ turn }) => turn === 0);
  const box = isStraight
    ? boxAround(
        [
          pointsOf({ ...shape, letters: [] }),
          letters.flatMap((letter) => cornersOf(letter, place)),
        ].flat(),
      )
    : boxAround(pointsOf(shape));
  knownBoxes.set(shape, box);
  return box;
}

function boxAround(points: ReadonlyArray<Point>): DrawnBox {
  const box = { bottom: -Infinity, left: Infinity, right: -Infinity, top: Infinity };
  for (const { x, y } of points) {
    box.bottom = Math.max(box.bottom, y);
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
  }
  return box;
}

function cornersOf(
  { commands, size, x, y }: WrittenLetter,
  { scale, x: left, y: top }: PrintPlace,
): ReadonlyArray<Point> {
  const outline = outlineOf(commands);
  const unit = size / UNITS_PER_EM;
  return outline.right < outline.left
    ? []
    : [
        {
          x: left + (x + outline.left * unit) * scale,
          y: top + (y - outline.bottom * unit) * scale,
        },
        { x: left + (x + outline.right * unit) * scale, y: top + (y - outline.top * unit) * scale },
      ];
}

function isTouching(one: DrawnBox, other: DrawnBox, room: number): boolean {
  return (
    one.left < other.right - room &&
    other.left < one.right - room &&
    one.top < other.bottom - room &&
    other.top < one.bottom - room
  );
}

function outlineOf(commands: WrittenLetter['commands']): DrawnBox {
  const known = knownOutlines.get(commands);
  if (known != null) {
    return known;
  }
  const outline = boxAround(commands.flatMap(({ points }) => points.map(([x, y]) => ({ x, y }))));
  knownOutlines.set(commands, outline);
  return outline;
}

export function pointsOf(shape: PrintShape): ReadonlyArray<Point> {
  const { place } = shape;
  const { scale, x: left, y: top } = place ?? plainPlace;
  let at = { x: 0, y: 0 };
  return [...shapePath(shape).matchAll(COMMAND_PATTERN)].flatMap(({ groups }) => {
    const { command = '', numbers: text = '' } = groups ?? {};
    const numbers = text.length === 0 ? [] : text.split(' ').map(Number);
    const points = placesOf(command, numbers, at);
    at = points.at(-1) ?? at;
    return points.map(({ x, y }) => ({ x: left + x * scale, y: top + y * scale }));
  });
}

export function touchedBy(
  boxes: ReadonlyArray<DrawnBox>,
  others: ReadonlyArray<DrawnBox>,
  room: number,
): ReadonlyArray<DrawnBox> {
  const strips = new Map<number, DrawnBox[]>();
  for (const box of boxes) {
    for (const strip of stripsOf(box)) {
      const known = strips.get(strip) ?? [];
      known.push(box);
      strips.set(strip, known);
    }
  }
  const touched = others.flatMap((other) =>
    stripsOf(other).flatMap((strip) =>
      (strips.get(strip) ?? []).filter((box) => box !== other && isTouching(box, other, room)),
    ),
  );
  return [...new Set(touched)];
}

function stripsOf({ bottom, top }: DrawnBox): ReadonlyArray<number> {
  const first = Math.floor(top / STRIP_IN_MILLIMETERS);
  const count = Math.floor(bottom / STRIP_IN_MILLIMETERS) - first + 1;
  return Array.from({ length: count }, (_strip, index) => first + index);
}

function placesOf(
  command: string,
  numbers: ReadonlyArray<number>,
  at: Point,
): ReadonlyArray<Point> {
  const [first = 0] = numbers;
  switch (command) {
    case 'H':
      return [{ x: first, y: at.y }];
    case 'V':
      return [{ x: at.x, y: first }];
    case 'h':
      return [{ x: at.x + first, y: at.y }];
  }
  return numbers.flatMap((x, index) =>
    index % AXIS_COUNT === 0 ? [{ x, y: numbers[index + 1] ?? 0 }] : [],
  );
}

export type DrawnBox = { bottom: number; left: number; right: number; top: number };

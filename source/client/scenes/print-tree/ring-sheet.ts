import type { Point } from '#source/client/motion/curves';
import type { WrittenLetter } from '#source/client/scenes/print-tree/letter-outlines';
import type { Noise } from '#source/client/scenes/print-tree/print-shapes';
import type { PrintShape, PrintSheet } from '#source/client/scenes/print-tree/print-types';
import type { RingPlate, RingPlates } from '#source/client/scenes/print-tree/ring-plates';
import { FamilySide } from '#source/client/family/family-types';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { childIds } from '#source/client/family/relatives';
import { wordmarkShape } from '#source/client/scenes/print-tree/brand-marks';
import {
  curvedText,
  LetterStyle,
  TextAlign,
  straightText,
  textWidth,
} from '#source/client/scenes/print-tree/letter-outlines';
import {
  branchNames,
  posterName,
  wrappedLines,
} from '#source/client/scenes/print-tree/print-names';
import {
  linePath,
  noiseFrom,
  rectanglePath,
  roundLinePath,
} from '#source/client/scenes/print-tree/print-shapes';
import { singleSheet } from '#source/client/scenes/print-tree/print-types';
import { ringPlates, ringShape, ringStart } from '#source/client/scenes/print-tree/ring-plates';
import { printTexts, ringSentence } from '#source/client/texts/print-texts';

const BARK_STROKES = 1500;
const DATE_SCALE = 0.7;
const FULL_TURN = Math.PI * 2;
const GLOW_STEPS = 24;
const LEGEND_SPACE = 32;
const LINE_SCALE = 1.06;
const middle = { x: 297, y: 311 };
const paper = { height: 841, width: 594 };
const barkColors = ['#8b6a3a', '#6d5230', '#b08a4c', '#52402a', '#3c3022'] as const;
const sideInks = {
  [FamilySide.FATHER]: { date: '#c5e4cb', edge: '#b9dcc2', fill: '#2c6a48', weak: '#1c3d2d' },
  [FamilySide.MOTHER]: { date: '#f9dba4', edge: '#f0c98a', fill: '#9a5a22', weak: '#4c3218' },
} satisfies Record<FamilySide, PlateInks>;
const legendStyle = { size: 6, style: LetterStyle.REGULAR };
const weakLegend = { dash: [1.9, 1.5], fill: '#1c3d2d', stroke: '#cfe3cf', width: 0.42 } as const;
const woodColors = [
  { color: [74, 58, 28], share: 0 },
  { color: [34, 52, 42], share: 0.25 },
  { color: [23, 39, 31], share: 0.7 },
  { color: [29, 42, 30], share: 1 },
] as const;

export function ringSheet(rootId: string): PrintSheet {
  const rings = ringPlates(rootId);
  const noise = noiseFrom(rootId);
  const weakIds = new Set(
    rings.plates.flatMap(({ id }) => (isWeakParent(id, rings.plates, rootId) ? [id] : [])),
  );
  return {
    ...paper,
    background: '#0f1d17',
    grid: singleSheet,
    personCount: new Set(rings.plates.map(({ id }) => id)).size + 1,
    shapes: [
      barkShapes(noise),
      woodShapes(),
      grainShapes(rings, noise),
      rings.veins.map((vein) => veinShape(vein, rings.band)),
      rings.plates.map((plate) => plateShape(plate, rings.band, weakIds.has(plate.id))),
      heartShapes(rootId),
      rings.plates.flatMap((plate) => plateTexts(plate, rings.band)),
      unknownShapes(rings),
      titleShapes(rootId, rings),
      legendShapes(rings, weakIds.size > 0 || rings.veins.some(({ isWeak }) => isWeak)),
    ].flat(),
    smallestText: Math.min(8, ...rings.plates.map(({ size }) => size)),
  };
}

function arcPoints(radius: number, start: number, end: number): ReadonlyArray<Point> {
  const count = Math.max(6, Math.ceil((Math.abs(end - start) * radius) / 3));
  return Array.from({ length: count + 1 }, (_item, index) =>
    pointAt(radius, start + ((end - start) * index) / count),
  );
}

function barkShapes(noise: Noise): ReadonlyArray<PrintShape> {
  const { outside } = ringShape;
  const strokes = barkColors.flatMap((stroke) =>
    [0.45, 0.8, 1.2].map((width) => ({ stroke, width })),
  );
  return [
    { fill: '#2b2217', path: ringPath(outside + 12.5, 0.8) },
    ...strokes.map(({ stroke, width }) => ({
      opacity: noise.between(0.6, 0.95),
      path: Array.from({ length: BARK_STROKES / strokes.length }, () => {
        const start = noise.between(0, FULL_TURN);
        const radius = outside + noise.between(2, 11.5);
        return linePath(arcPoints(radius, start, start + noise.between(0.008, 0.05)));
      }).join(''),
      stroke,
      width,
    })),
  ];
}

function grainShapes({ band, ringCount }: RingPlates, noise: Noise): ReadonlyArray<PrintShape> {
  const rings = Array.from({ length: ringCount }, (_item, index) => ringStart(index, band));
  const grainPaths = rings.flatMap((start, ring) => {
    const lineCount = ring === 0 ? 8 : Math.round(band / 3.6);
    return Array.from({ length: lineCount }, (_item, index) =>
      ringPath(
        start +
          ((ring === 0 ? ringShape.heart : band) * (index + 1)) / (lineCount + 1) +
          noise.spread(0.9),
        0.18,
      ),
    );
  });
  const edges = [...rings.slice(1), ringShape.outside].map((radius) => ringPath(radius, 0));
  return [
    { opacity: 0.17, path: grainPaths.join(''), stroke: '#e6bf72', width: 0.22 },
    { opacity: 0.5, path: edges.join(''), stroke: '#e6bf72', width: 0.32 },
  ];
}

function heartShapes(rootId: string): ReadonlyArray<PrintShape> {
  const { heart } = ringShape;
  const wanted = { size: 8.2, style: LetterStyle.REGULAR };
  const { lines, width } = wrappedLines(posterName(rootId), wanted, { lineCount: 4, width: 34 });
  const size = wanted.size * Math.min(1, 50 / width);
  const first = middle.y - (lines.length * size * LINE_SCALE) / 2 + size * 0.8;
  const glowRings = Array.from({ length: GLOW_STEPS }, (_item, index) => {
    const share = index / GLOW_STEPS;
    return {
      fill: mixedColor([217, 158, 72], [247, 216, 152], share),
      path: ringPath((heart - 1) * (1 - share), 0),
    };
  });
  const grainPaths = [2, 3, 4, 5, 6, 7, 8].map((step) => ringPath((heart * step) / 9, 0.15));
  return [
    ...glowRings,
    { opacity: 0.28, path: grainPaths.join(''), stroke: '#7a4c1c', width: 0.25 },
    {
      fill: '#2a1a0c',
      letters: lines.flatMap((line, index) =>
        straightText(line, { ...wanted, size, x: middle.x, y: first + index * size * LINE_SCALE }),
      ),
    },
  ];
}

function isWeakParent(id: string, plates: ReadonlyArray<RingPlate>, rootId: string): boolean {
  const shown = new Set([rootId, ...plates.map((plate) => plate.id)]);
  return childIds(id).some((childId) => shown.has(childId) && isWeakLinkBetween(id, childId));
}

function legendShapes({ plates }: RingPlates, hasWeak: boolean): ReadonlyArray<PrintShape> {
  const sides = new Set(plates.map(({ side }) => side));
  const items = [
    [FamilySide.FATHER, FamilySide.MOTHER].flatMap((side) =>
      sides.has(side)
        ? [{ shape: { fill: sideInks[side].fill }, text: printTexts.sides[side] }]
        : [],
    ),
    hasWeak ? [{ shape: weakLegend, text: printTexts.probableLegend }] : [],
  ]
    .flat()
    .map(({ shape, text }) => ({
      shape,
      text,
      width: LEGEND_SPACE + textWidth(text, legendStyle),
    }));
  let total = 0;
  for (const { width } of items) {
    total += width;
  }
  let x = middle.x - (total - LEGEND_SPACE + 14) / 2;
  return items.flatMap(({ shape, text, width }) => {
    const left = x;
    x += width;
    return [
      { ...shape, path: rectanglePath(left, 785, 11, 6.4) },
      {
        fill: '#e9dcbd',
        letters: straightText(text, {
          align: TextAlign.LEFT,
          ...legendStyle,
          x: left + 14,
          y: 790.2,
        }),
      },
    ];
  });
}

function mixedColor(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  share: number,
): string {
  const parts = from.map((part, index) => Math.round(part + ((to[index] ?? part) - part) * share));
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

function plateReach(ring: number, band: number): PlateReach {
  const from = ringStart(ring, band) + 2.3;
  return { from, to: from + band - 4.6 + (ring === 1 ? 3 : 0) };
}

function plateShape(plate: RingPlate, band: number, isWeak: boolean): PrintShape {
  const { from, to } = plateReach(plate.ring, band);
  const seam = 0.7 / ((from + to) / 2);
  const start = plate.start + (plate.isFirst && plate.ring > 1 ? 0 : seam);
  const end = plate.end - (plate.isLast && plate.ring > 1 ? 0 : seam);
  const outlinePoints = [
    arcPoints(from, start, end),
    arcPoints(to, start, end).toReversed(),
  ].flat();
  const inks = sideInks[plate.side ?? FamilySide.FATHER];
  const path = `${linePath(outlinePoints)}Z`;
  return isWeak
    ? { dash: [2.2, 1.6], fill: inks.weak, path, stroke: inks.edge, width: 0.5 }
    : { fill: inks.fill, path, stroke: inks.fill, width: 1 };
}

function plateTexts(plate: RingPlate, band: number): ReadonlyArray<PrintShape> {
  const { dates, end, lines, side, size, start } = plate;
  const { from, to } = plateReach(plate.ring, band);
  const turn = (start + end) / 2;
  const isReadFromOutside = Math.sin(turn) <= 0.02;
  const dateSize = size * DATE_SCALE;
  const height = lines.length * size * LINE_SCALE + (dates.length === 0 ? 0 : dateSize * 1.12);
  const written = (
    text: string,
    style: LetterStyle,
    textSize: number,
    base: number,
  ): ReadonlyArray<WrittenLetter> =>
    curvedText(text, {
      isReadFromOutside,
      middle: turn,
      pointAt,
      radius: (from + to) / 2 + (isReadFromOutside ? -base : base),
      size: textSize,
      style,
    });
  const first = -height / 2 + size * 0.8;
  return [
    {
      fill: '#fdf6e4',
      letters: lines.flatMap((line, index) =>
        written(line, LetterStyle.REGULAR, size, first + index * size * LINE_SCALE),
      ),
    },
    {
      fill: sideInks[side ?? FamilySide.FATHER].date,
      letters: written(dates, LetterStyle.ITALIC, dateSize, height / 2 - dateSize * 0.27),
    },
  ];
}

function pointAt(radius: number, angle: number): Point {
  const wave =
    0.55 * Math.sin(3 * angle + 1) +
    0.4 * Math.sin(5 * angle + 0.3) +
    0.3 * Math.sin(8 * angle + 2) +
    0.18 * Math.sin(13 * angle);
  const reach = radius * (1 + 0.0075 * wave * Math.min(1, radius / 60));
  return { x: middle.x + reach * Math.cos(angle), y: middle.y + reach * Math.sin(angle) };
}

function ringPath(radius: number, sway: number): string {
  const count = Math.max(48, Math.ceil(radius * 0.9));
  const points = Array.from({ length: count }, (_item, index) => {
    const angle = (index / count) * FULL_TURN;
    const reach =
      radius + sway * (Math.sin(6 * angle + radius) + 0.6 * Math.sin(17 * angle + radius));
    return pointAt(reach, angle);
  });
  return `${linePath(points)}Z`;
}

function titleShapes(rootId: string, { ringCount }: RingPlates): ReadonlyArray<PrintShape> {
  const name = firstName(rootId);
  const line = printTexts.branchLine(branchNames(rootId), name);
  return [
    wordmarkShape({ scale: 0.082, x: middle.x, y: 614 }, '#eec677'),
    {
      fill: '#f3e4c2',
      letters: straightText(line, {
        size: 11.2,
        spacing: 2.8,
        style: LetterStyle.REGULAR,
        x: middle.x,
        y: 728,
      }),
    },
    {
      fill: '#d9c79d',
      letters: straightText(ringSentence(name, ringCount - 1), {
        size: 7.8,
        style: LetterStyle.ITALIC,
        x: middle.x,
        y: 751,
      }),
    },
  ];
}

function unknownShapes({ band, plates, ringCount }: RingPlates): ReadonlyArray<PrintShape> {
  const ring = Math.max(2, ringCount - 3);
  const radius = ringStart(ring, band) + band / 2;
  const taken = plates
    .filter((plate) => Math.abs(plate.ring - ring) <= 0)
    .toSorted((one, other) => one.start - other.start);
  const [first] = taken;
  let widest =
    taken.length === 0 ? { angle: -Math.PI / 2, turn: FULL_TURN } : { angle: 0, turn: 0 };
  for (const [index, { end }] of taken.entries()) {
    const next = taken[index + 1]?.start ?? (first?.start ?? 0) + FULL_TURN;
    if (next - end > widest.turn) {
      widest = { angle: (end + next) / 2, turn: next - end };
    }
  }
  if (widest.turn * radius < 130) {
    return [];
  }
  const isReadFromOutside = Math.sin(widest.angle) <= 0;
  return [
    {
      fill: '#f0cf92',
      letters: curvedText(printTexts.stillUnknown, {
        isReadFromOutside,
        middle: widest.angle,
        pointAt,
        radius: radius + (isReadFromOutside ? -3 : 3),
        size: 12,
        spacing: 0.5,
        style: LetterStyle.ITALIC,
      }),
      opacity: 0.85,
    },
  ];
}

function veinShape(
  { from, isWeak, ring, to }: RingPlates['veins'][number],
  band: number,
): PrintShape {
  const start = plateReach(ring, band).to;
  const end = ringStart(ring + 1, band) + 2.9;
  const points = Array.from({ length: 25 }, (_item, index) => {
    const share = index / 24;
    const eased = share * share * (3 - 2 * share);
    return pointAt(start + (end - start) * share, from + (to - from) * eased);
  });
  const path = linePath(points);
  return isWeak
    ? { dash: [1.5, 1.3], path, stroke: '#f0cd85', width: 1 }
    : { path: roundLinePath(points), stroke: '#f0cd85', width: 1.5 };
}

function woodShapes(): ReadonlyArray<PrintShape> {
  const [innermost] = woodColors;
  const outermost = woodColors.at(-1) ?? innermost;
  return Array.from({ length: GLOW_STEPS }, (_item, index) => {
    const share = 1 - index / GLOW_STEPS;
    const after = woodColors.find((stop) => stop.share >= share) ?? outermost;
    const before = woodColors[Math.max(0, woodColors.indexOf(after) - 1)] ?? innermost;
    const reach = after.share - before.share;
    const progress = reach === 0 ? 0 : (share - before.share) / reach;
    return {
      fill: mixedColor(before.color, after.color, progress),
      path: ringPath((ringShape.outside + 1.2) * share, 0),
    };
  });
}

type PlateInks = { date: string; edge: string; fill: string; weak: string };

type PlateReach = { from: number; to: number };

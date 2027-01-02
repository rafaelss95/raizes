import type { Point } from '#source/client/motion/curves';
import type { BranchNode } from '#source/client/scenes/print-tree/canopy-branches';
import type { CanopySlot } from '#source/client/scenes/print-tree/canopy-slots';
import type { Noise } from '#source/client/scenes/print-tree/print-shapes';
import type { PrintShape, PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { FamilySide } from '#source/client/family/family-types';
import { isWeakLink } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { wordmarkShape } from '#source/client/scenes/print-tree/brand-marks';
import { canopyShape, grownBranches } from '#source/client/scenes/print-tree/canopy-branches';
import { canopySlots } from '#source/client/scenes/print-tree/canopy-slots';
import { trunkShapes } from '#source/client/scenes/print-tree/canopy-trunk';
import {
  LetterStyle,
  TextAlign,
  straightText,
  textWidth,
} from '#source/client/scenes/print-tree/letter-outlines';
import {
  branchNames,
  posterDates,
  posterName,
  wrappedLines,
} from '#source/client/scenes/print-tree/print-names';
import {
  ellipsePath,
  leafPath,
  linePath,
  noiseFrom,
  roundLinePath,
} from '#source/client/scenes/print-tree/print-shapes';
import { singleSheet } from '#source/client/scenes/print-tree/print-types';
import { printTexts } from '#source/client/texts/print-texts';
import { least } from '#source/domain/extremes';

const DATE_SCALE = 0.72;
const FOLIAGE_LAYERS = 3;
const LINE_SCALE = 1.05;
const LEAF_LIMIT = 442;
const paper = { height: 594, width: 420 };
const colors = {
  background: '#f6ecd4',
  ink: '#2a1c10',
  medallion: '#fbf5e6',
  root: '#5b4029',
  title: '#6b4722',
};
const branchColors = {
  [FamilySide.FATHER]: '#5a432c',
  [FamilySide.MOTHER]: '#66452a',
} satisfies Record<FamilySide, string>;
const leafColors = {
  [FamilySide.FATHER]: ['#2f5d3f', '#3f7550', '#56895f', '#6f9c70', '#8fb283', '#274d38'],
  [FamilySide.MOTHER]: ['#a45f24', '#bd7a30', '#cf9443', '#dcae62', '#8e4e22', '#c4883f'],
} as const satisfies Record<FamilySide, ReadonlyArray<string>>;
const sideColors = {
  [FamilySide.FATHER]: '#2f5d3f',
  [FamilySide.MOTHER]: '#a0591f',
} satisfies Record<FamilySide, string>;
const otherSide = {
  [FamilySide.FATHER]: FamilySide.MOTHER,
  [FamilySide.MOTHER]: FamilySide.FATHER,
} satisfies Record<FamilySide, FamilySide>;
const weakDash = [2.2, 1.7] as const;
const nameSizes = [
  { size: 9.2, width: 62 },
  { size: 8.2, width: 50 },
  { size: 7.2, width: 44 },
  { size: 6.1, width: 37 },
  { size: 5.5, width: 34 },
] as const;

export function canopySheet(rootId: string): PrintSheet {
  const slots = canopySlots(rootId);
  const medallions = slots.flatMap((slot) => medallionOf(slot));
  const noise = noiseFrom(rootId);
  const isCovered = (point: Point, margin: number): boolean =>
    medallions.some(
      ({ across, down, x, y }) =>
        ((point.x - x) / (across + margin)) ** 2 + ((point.y - y) / (down + margin)) ** 2 < 1,
    );
  const nodes = grownBranches(slots, isCovered, noise);
  return {
    ...paper,
    background: colors.background,
    grid: singleSheet,
    limit: null,
    personCount: new Set(medallions.map(({ personId }) => personId)).size,
    shapes: [
      branchShapes(nodes, false),
      trunkShapes(noise),
      branchShapes(nodes, true),
      foliage(nodes, isCovered, noise),
      medallions.toReversed().flatMap((medallion) => medallionShapes(medallion)),
      titleShapes(rootId),
      medallions.some(({ isWeak }) => isWeak) ? weakLegend() : [],
    ].flat(),
    smallestText: least(medallions.map(({ size }) => size)),
  };
}

function branchShapes(
  nodes: ReadonlyArray<BranchNode>,
  isThick: boolean,
): ReadonlyArray<PrintShape> {
  const paths = new Map<string, PathGroup>();
  for (const node of nodes) {
    const from = nodes[node.parent];
    const width = Math.ceil(node.radius * 20) / 10;
    if (from == null || width >= 1 !== isThick) {
      continue;
    }
    const stroke = node.side == null ? colors.root : branchColors[node.side];
    const key = `${width.toFixed(1)} ${stroke}`;
    const group = paths.get(key) ?? { path: [], stroke, width };
    group.path.push(roundLinePath([from, node]));
    paths.set(key, group);
  }
  return [...paths.values()]
    .toSorted((one, other) => one.width - other.width)
    .map(({ path, stroke, width }) => ({ path: path.join(''), stroke, width }));
}

function foliage(
  nodes: ReadonlyArray<BranchNode>,
  isCovered: (point: Point, margin: number) => boolean,
  noise: Noise,
): ReadonlyArray<PrintShape> {
  const layers = new Map<string, string[]>();
  const veins: string[] = [];
  for (const node of nodes) {
    for (const leaf of leavesOf(node, nodes[node.parent], noise)) {
      const point = {
        x: node.x + leaf.length * Math.cos(leaf.angle),
        y: node.y + leaf.length * Math.sin(leaf.angle),
      };
      if (node.y > LEAF_LIMIT || isCovered(point, -0.6) || isCovered(node, -1.2)) {
        continue;
      }
      const key = `${Math.floor(noise.between(0, FOLIAGE_LAYERS))} ${leaf.color}`;
      const layerPaths = layers.get(key) ?? [];
      layerPaths.push(leafPath(node, leaf.angle, leaf.length));
      layers.set(key, layerPaths);
      veins.push(
        linePath([
          node,
          { x: node.x + (point.x - node.x) * 0.86, y: node.y + (point.y - node.y) * 0.86 },
        ]),
      );
    }
  }
  const leaves = [...layers.entries()]
    .map(([key, paths]) => ({ key, path: paths.join('') }))
    .toSorted((one, other) => one.key.localeCompare(other.key))
    .map(({ key, path }) => ({ fill: key.slice(2), path }));
  return [...leaves, { opacity: 0.24, path: veins.join(''), stroke: '#ffffff', width: 0.2 }];
}

function leavesOf(
  node: BranchNode,
  from: BranchNode | undefined,
  noise: Noise,
): ReadonlyArray<GrownLeaf> {
  if (from == null || node.isLimb || node.radius > 0.62) {
    return [];
  }
  const angle = Math.atan2(node.y - from.y, node.x - from.x);
  const inner = noise.chance(0.62) ? [noise.pick([-0.9, 0.9])] : [];
  const turns = node.childCount === 0 ? [-0.66, 0.66, 0] : inner;
  const middleShare = Math.max(0, 1 - Math.abs(node.x - canopyShape.middle.x) / 26);
  return turns.map((turn) => {
    const side = node.side ?? FamilySide.FATHER;
    const shown = noise.chance(middleShare * 0.45) ? otherSide[side] : side;
    return {
      angle: angle + turn + noise.spread(0.5),
      color: noise.pick(leafColors[shown]),
      length: noise.between(4.6, 8.2),
    };
  });
}

function medallionOf(slot: CanopySlot): ReadonlyArray<Medallion> {
  const { generation, personId } = slot;
  const wanted = nameSizes[generation - 1];
  if (personId == null || wanted == null) {
    return [];
  }
  const style = { size: wanted.size, style: LetterStyle.REGULAR };
  const wrapped = wrappedLines(posterName(personId), style, { lineCount: 4, width: wanted.width });
  const dates = posterDates(personId);
  const dateStyle = { size: wanted.size * DATE_SCALE, style: LetterStyle.ITALIC };
  const widest = Math.max(wrapped.width, textWidth(dates, dateStyle));
  const fitting = Math.min(1, (wanted.width + 1) / widest);
  const size = wanted.size * fitting;
  const height =
    wrapped.lines.length * size * LINE_SCALE + (dates.length === 0 ? 0 : size * DATE_SCALE * 1.25);
  return [
    {
      ...slot,
      across: ((widest * fitting) / 2) * 1.12 + size * LINE_SCALE,
      dates,
      down: (height / 2) * 1.12 + size * 0.95,
      height,
      isWeak: isWeakLink(personId),
      lines: wrapped.lines,
      personId,
      size,
    },
  ];
}

function medallionShapes(medallion: Medallion): ReadonlyArray<PrintShape> {
  const { across, dates, down, height, isWeak, lines, side, size, x, y } = medallion;
  const stroke = side == null ? colors.root : sideColors[side];
  const first = y - height / 2 + size * 0.8;
  const names = lines.map((line, index) =>
    straightText(line, {
      size,
      style: LetterStyle.REGULAR,
      x,
      y: first + index * size * LINE_SCALE,
    }),
  );
  const dateSize = size * DATE_SCALE;
  const dateLine = first + lines.length * size * LINE_SCALE - size * 0.02;
  return [
    { fill: '#2b1d10', opacity: 0.16, path: ellipsePath({ x, y: y + 0.7 }, across, down) },
    {
      ...(isWeak ? { dash: weakDash } : {}),
      fill: colors.medallion,
      path: ellipsePath({ x, y }, across, down),
      stroke,
      width: isWeak ? 0.8 : 0.55,
    },
    { path: ellipsePath({ x, y }, across - 1.15, down - 1.15), stroke, width: 0.22 },
    { fill: colors.ink, letters: names.flat() },
    {
      fill: stroke,
      letters: straightText(dates, { size: dateSize, style: LetterStyle.ITALIC, x, y: dateLine }),
    },
  ];
}

function titleShapes(rootId: string): ReadonlyArray<PrintShape> {
  const line = printTexts.branchLine(branchNames(rootId), firstName(rootId));
  const style = { size: 7.4, spacing: 1.7, style: LetterStyle.REGULAR };
  const { x } = canopyShape.middle;
  return [
    wordmarkShape({ scale: 0.032, x, y: 535 }, colors.title),
    { fill: '#4a3320', letters: straightText(line, { ...style, x, y: 577 }) },
  ];
}

function weakLegend(): ReadonlyArray<PrintShape> {
  const style = { size: 4.6, style: LetterStyle.ITALIC };
  const { x } = canopyShape.middle;
  const start = x - (textWidth(printTexts.probableLegend, style) + 15) / 2;
  const y = 586;
  return [
    { dash: weakDash, path: `M${start} ${y - 1.4}h12`, stroke: colors.root, width: 0.8 },
    {
      fill: colors.root,
      letters: straightText(printTexts.probableLegend, {
        ...style,
        align: TextAlign.LEFT,
        x: start + 15,
        y,
      }),
    },
  ];
}

type GrownLeaf = { angle: number; color: string; length: number };

type Medallion = CanopySlot & MedallionParts;

type MedallionParts = {
  across: number;
  dates: string;
  down: number;
  height: number;
  isWeak: boolean;
  lines: ReadonlyArray<string>;
  personId: string;
  size: number;
};

type PathGroup = { path: string[]; stroke: string; width: number };

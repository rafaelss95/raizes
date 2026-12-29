import type { Point } from '#source/client/motion/curves';
import type { TextStyle } from '#source/client/scenes/book/book-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import type { FanRow, FanSector, FanShape } from '#source/client/tree/fan/fan-geometry';
import { findPerson } from '#source/client/family/family-store';
import { firstName, initials } from '#source/client/family/names';
import { ancestorDepths } from '#source/client/family/relatives';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { bookYears } from '#source/client/scenes/book/book-people';
import {
  bookColors,
  BookFont,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { continuedText } from '#source/client/texts/book-texts';
import { lightFanColors, ringOpacity } from '#source/client/tree/fan/fan-colors';
import {
  fanShape,
  LAST_CURVED_RING,
  pointAt,
  rowSectors,
} from '#source/client/tree/fan/fan-geometry';
import { ancestorRows } from '#source/client/views/fan-layout';

const card = { face: 9, height: 82, radius: 4, side: 3, width: 50 };
const fan = {
  area: { height: 300, isCovered: false, left: 0, top: 0, width: 440 },
  left: 21,
  textSize: 8,
  top: 96,
};
const GRANDPARENT_COUNT = 4;
const LIMB_STEP_COUNT = 24;
const MINIMUM_OPACITY_OF_LIGHT_TEXT = 0.7;
const TREE_ROW_COUNT = 4;
const TREE_SIDE = 14;
const summitLabel = { ...textStyles.caption, color: bookColors.accent, size: 6.5 };
const trunk = { ground: 44, height: 56 };
const treeColors = { father: '#64836e', mother: '#c98f57', trunk: '#5b4636' };

export function writeBookFan(writer: BookWriter, rootId: string): number {
  const rows = ancestorRows([[rootId]]);
  const shape = placedShape(fanShape(fan.area, rows.length - 1));
  for (const [index, row] of rows.slice(1).entries()) {
    for (const sector of rowSectors(row, index + 1, rows[index] ?? [], shape)) {
      writeSector(writer, sector, shape);
    }
  }
  const { center, radius } = shape;
  const [coreRadius = 0] = radius;
  writer.path(sectorPath(shape, { end: 0, inner: 0, outer: coreRadius, start: -Math.PI }), {
    fill: bookColors.ink,
  });
  writer.turnedLine(firstName(rootId), {
    angle: 0,
    style: fittedStyle(writer, firstName(rootId), coreRadius * 1.5, bookColors.paper),
    x: center.x,
    y: center.y - coreRadius / 2.6,
  });
  writer.mention(rootId);
  return center.y;
}

export function bookTreeHeight(rootId: string, step: number): number {
  return (treeRows(rootId).length - 1) * step + card.height + trunk.height;
}

export function writeBookTree(
  writer: BookWriter,
  { color, rootId, step, top }: BookTree,
): ReadonlyArray<TreeSummit> {
  const rows = treeRows(rootId);
  const places = rows.flatMap((row, level) =>
    row.flatMap((id, index) => {
      const spot = { index, level, rowCount: rows.length, step, top };
      const own = color ?? sideColor(level, index);
      return id != null && isShown(id) ? [{ ...spot, color: own, id, ...cardPoint(spot) }] : [];
    }),
  );
  writeTrunk(writer, top + (rows.length - 1) * step);
  for (const place of places) {
    writeLimb(writer, place);
  }
  for (const place of places) {
    writeCard(writer, place);
  }
  const { pageNumber } = writer;
  return places.flatMap(({ color: own, id, level, x, y }) => {
    const isSummit = level === TREE_ROW_COUNT - 1 && hasShownAncestors(id);
    return isSummit ? [{ color: own, id, pageNumber, x, y }] : [];
  });
}

export function writeSummitPage(
  writer: BookWriter,
  { pageNumber, x, y }: TreeSummit,
  branchPage: number,
): void {
  const place = { align: TextAlign.CENTER, width: card.width, x: x - card.width / 2 };
  const text = continuedText(branchPage);
  writer.lineOnPage(pageNumber, { place, style: summitLabel, text, y: y - 4 });
}

function cardPoint({ index, level, rowCount, step, top }: TreeSpot): Point {
  const width = pageSize.width - TREE_SIDE * 2;
  return {
    x: TREE_SIDE + (width * (index + 0.5)) / 2 ** level,
    y: top + (rowCount - 1 - level) * step,
  };
}

function fittedStyle(writer: BookWriter, text: string, width: number, color: string): TextStyle {
  const fitting = Math.min(
    1,
    width / writer.widthOf(text, { font: BookFont.BOLD, size: fan.textSize }),
  );
  return { color, font: BookFont.BOLD, lineHeight: fan.textSize, size: fan.textSize * fitting };
}

function hasShownAncestors(id: string): boolean {
  return [...ancestorDepths(id).keys()].some((ancestor) => ancestor !== id && isShown(ancestor));
}

function isShown(id: string | null): boolean {
  const person = findPerson(id);
  return person != null && person.isPlaceholder !== true;
}

function leafPath({ x, y }: Point, angle: number, size: number): string {
  const along = (distance: number, turn: number): string =>
    `${(x + distance * Math.cos(angle + turn)).toFixed(1)} ${(y + distance * Math.sin(angle + turn)).toFixed(1)}`;
  return `M ${x.toFixed(1)} ${y.toFixed(1)} Q ${along(size * 0.7, -0.6)} ${along(size, 0)} Q ${along(size * 0.7, 0.6)} ${x.toFixed(1)} ${y.toFixed(1)} Z`;
}

function placedShape(shape: FanShape): FanShape {
  const { center, worldWidth } = shape;
  const left = fan.left + (fan.area.width - worldWidth) / 2;
  return { ...shape, center: { x: center.x + left, y: center.y + fan.top } };
}

function sectorColor({ count, index, ring }: FanSector): string {
  const { grandparents, parents } = lightFanColors;
  const color =
    ring === 1 ? parents[index] : grandparents[Math.floor((index * GRANDPARENT_COUNT) / count)];
  return color ?? bookColors.faint;
}

function sectorPath(shape: FanShape, { end, inner, outer, start }: SectorArc): string {
  const at = (distance: number, angle: number): string => {
    const { x, y } = pointAt(shape, distance, angle);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  return `M ${at(inner, start)} L ${at(outer, start)} A ${outer} ${outer} 0 0 1 ${at(outer, end)} L ${at(inner, end)} A ${inner} ${inner} 0 0 0 ${at(inner, start)} Z`;
}

function sideColor(level: number, index: number): string {
  if (level === 0) {
    return treeColors.trunk;
  }
  return index < 2 ** (level - 1) ? treeColors.father : treeColors.mother;
}

function writeCard(writer: BookWriter, { color, id, x, y }: TreePlace): void {
  const person = findPerson(id);
  if (person == null) {
    return;
  }
  const place = {
    align: TextAlign.CENTER,
    width: card.width - card.side * 2,
    x: x - card.width / 2 + card.side,
  };
  writer.rectangle(
    { height: card.height, width: card.width, x: x - card.width / 2, y },
    { border: color, fill: bookColors.paper },
  );
  writer.circle(x, y + card.face + 6, card.face, { border: color, fill: bookColors.paper });
  const faceStyle = { ...textStyles.label, color, size: 7 };
  writer.line(initials(person.name), y + card.face + 8.4, faceStyle, place);
  const nameStyle = { color: bookColors.ink, font: BookFont.BOLD, lineHeight: 8.4, size: 7 };
  for (const [lineIndex, line] of writer.wrapped(person.name, nameStyle, place.width).entries()) {
    writer.line(line, y + 35 + lineIndex * nameStyle.lineHeight, nameStyle, place);
  }
  writer.line(
    bookYears(person) ?? '',
    y + card.height - 5,
    { ...textStyles.label, size: 5.6 },
    place,
  );
  writer.mention(id);
}

function writeLimb(writer: BookWriter, place: TreePlace): void {
  const { color, id, index, level, x, y } = place;
  if (level === 0) {
    return;
  }
  const child = cardPoint({ ...place, index: Math.floor(index / 2), level: level - 1 });
  const start = { x, y: y + card.height };
  const middle = (start.y + child.y) / 2;
  const points = bezierPoints(
    [child, { x: child.x, y: middle }, { x, y: middle }, start],
    LIMB_STEP_COUNT,
  );
  const width = 9 / level;
  writer.path(ribbonPath(points, width, width * 0.6), { fill: treeColors.trunk });
  for (const leafIndex of Array.from({ length: 9 }).keys()) {
    const point = points[3 + leafIndex * 2] ?? start;
    const turn = leafIndex % 2 === 0 ? 0.4 : Math.PI - 0.4;
    const angle = -turn + (seededNoise(id, leafIndex) - 0.5);
    writer.path(leafPath(point, angle, 9 + seededNoise(id, leafIndex + 20) * 5), { fill: color });
  }
}

function writeSector(writer: BookWriter, sector: FanSector, shape: FanShape): void {
  const { endAngle, id, middleAngle, ring, startAngle, x, y } = sector;
  const inner = shape.radius[ring - 1] ?? 0;
  const outer = shape.radius[ring] ?? 0;
  const person = isShown(id) ? findPerson(id) : null;
  const opacity = person == null ? 0.08 : ringOpacity(ring);
  writer.path(sectorPath(shape, { end: endAngle, inner, outer, start: startAngle }), {
    border: bookColors.paper,
    fill: sectorColor(sector),
    opacity,
  });
  if (person == null) {
    return;
  }
  const isCurved = ring <= LAST_CURVED_RING;
  const isLeft = middleAngle < -Math.PI / 2;
  const radialAngle = isLeft ? middleAngle + Math.PI : middleAngle;
  const room = isCurved ? ((inner + outer) / 2) * (endAngle - startAngle) : outer - inner;
  const color = opacity < MINIMUM_OPACITY_OF_LIGHT_TEXT ? bookColors.ink : bookColors.paper;
  const name = firstName(person.id);
  writer.turnedLine(name, {
    angle: isCurved ? middleAngle + Math.PI / 2 : radialAngle,
    style: fittedStyle(writer, name, room - 5, color),
    x,
    y,
  });
  writer.mention(person.id);
}

function treeRows(rootId: string): ReadonlyArray<FanRow> {
  const rows = ancestorRows([[rootId]]).slice(0, TREE_ROW_COUNT);
  return rows.slice(0, rows.findLastIndex((row) => row.some((id) => isShown(id))) + 1);
}

function writeTrunk(writer: BookWriter, cardTop: number): void {
  const x = pageSize.width / 2;
  const start = { x, y: cardTop + card.height };
  const ground = start.y + trunk.ground;
  writer.path(
    ribbonPath(
      bezierPoints([start, start, { x, y: ground }, { x, y: ground }], LIMB_STEP_COUNT),
      12,
      18,
    ),
    { fill: treeColors.trunk },
  );
  for (const reach of [-70, -38, 38, 70]) {
    const base = { x, y: ground - 8 };
    const end = { x: x + reach, y: ground + 12 };
    const bend = { x: x + reach * 0.3, y: ground + 10 };
    writer.path(ribbonPath(bezierPoints([base, bend, bend, end], LIMB_STEP_COUNT), 9, 1), {
      fill: treeColors.trunk,
    });
  }
}

type BookTree = { color?: string; rootId: string; step: number; top: number };

type SectorArc = { end: number; inner: number; outer: number; start: number };

type TreePage = { pageNumber: number };

type TreePerson = { color: string; id: string };

type TreePlace = Point & TreePerson & TreeSpot;

type TreeSpot = { index: number; level: number; rowCount: number; step: number; top: number };

export type TreeSummit = Point & TreePerson & TreePage;

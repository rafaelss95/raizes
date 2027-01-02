import type { FamilyLayout, FamilyRow } from '#source/client/scenes/print-tree/family-layout';
import type { FamilyLink } from '#source/client/scenes/print-tree/family-links';
import type { ListTile, PersonTile } from '#source/client/scenes/print-tree/family-tiles';
import type { PrintShape, PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { isKeptByFilters } from '#source/client/controls/tree-matches';
import { family } from '#source/client/family/family-store';
import { LinkLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { ancestorDepths, coupleIds } from '#source/client/family/relatives';
import { areParentsApart, UnionKind, unionKind } from '#source/client/family/union-kind';
import { unionLevel } from '#source/client/family/union-level';
import { brandTreeShapes, wordmarkShape } from '#source/client/scenes/print-tree/brand-marks';
import { familyLayout } from '#source/client/scenes/print-tree/family-layout';
import { LinkMark } from '#source/client/scenes/print-tree/family-links';
import {
  DATE_SCALE,
  listHeight,
  listOfTile,
  listSizes,
  NAME_LINE,
  personOfTile,
  tileHeight,
  unionWordSizes,
} from '#source/client/scenes/print-tree/family-tiles';
import { FamilyVines } from '#source/client/scenes/print-tree/family-vines';
import {
  LetterStyle,
  TextAlign,
  straightText,
  textWidth,
} from '#source/client/scenes/print-tree/letter-outlines';
import {
  leafPath,
  rectanglePath,
  ellipsePath,
  roundLinePath,
} from '#source/client/scenes/print-tree/print-shapes';
import { generationRowText, printTexts } from '#source/client/texts/print-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { least } from '#source/domain/extremes';

const LABEL_ROOM_IN_MILLIMETERS = 3;
const LEGEND_COLUMN = 36;
const LEGEND_TOP = 250;
const UNION_LEGEND_COLUMN = 38;
const colors = {
  background: '#f8f0dc',
  band: '#efe5ca',
  chosen: '#f3d58f',
  ink: '#241a10',
  neutral: '#5b4029',
  quiet: '#7a6444',
  title: '#7a5120',
};
const labelStyle = { size: 6, style: LetterStyle.ITALIC };
const printedRings = { gap: 0.95, radius: 1.35 };
const unionInks = { certain: '#2e9150', unsure: '#756f64' };
const branchInks = ['#2c6a45', '#6d8427', '#a8472a', '#b97a14'] as const;

export function familySheet(rootId: string): PrintSheet {
  const layout = familyLayout(rootId, isKeptByFilters);
  const { paper, rows } = layout;
  const inkOf = personInks();
  const vines = new FamilyVines(inkOf);
  vines.grow(layout);
  const tiles = rows.flatMap((row) => rowShapes(row, rootId, inkOf));
  const texts = textSizes(layout);
  return {
    background: colors.background,
    grid: paper.grid,
    height: paper.height,
    limit: null,
    personCount: texts.personCount,
    shapes: [
      bandShapes(layout, rootId),
      vines.shapes(),
      tiles,
      titleShapes(paper.titleMiddle),
      legendShapes(layout.links, paper.titleMiddle),
      unionLegend(paper.titleMiddle),
    ].flat(),
    smallestText: texts.smallest,
    width: paper.width,
  };
}

function bandShapes(layout: FamilyLayout, rootId: string): ReadonlyArray<PrintShape> {
  const { paper, rows } = layout;
  const rootLevel = rows.find((row) => peopleIn(row).includes(rootId))?.level ?? 0;
  const name = firstName(rootId);
  return rows.flatMap(({ height, level, top }, index) => {
    const start = top - 9;
    const text = generationRowText(level - rootLevel, name);
    const share = Math.min(1, (height - LABEL_ROOM_IN_MILLIMETERS) / textWidth(text, labelStyle));
    const label = {
      fill: '#7a5c33',
      letters: straightText(text, {
        ...labelStyle,
        isUpright: true,
        size: labelStyle.size * share,
        x: 19,
        y: start + height / 2,
      }),
    };
    const band = { fill: colors.band, path: rectanglePath(-3, start, paper.width + 6, height) };
    return index % 2 === 0 ? [band, label] : [label];
  });
}

function isCouple(first: string, second: string): boolean {
  return coupleIds(first).includes(second) && !areParentsApart(first, second);
}

function legendShapes(
  links: ReadonlyArray<FamilyLink>,
  titleMiddle: number,
): ReadonlyArray<PrintShape> {
  const { branches } = family();
  const left = titleMiddle - (branches.length * LEGEND_COLUMN) / 2;
  const written = (text: string, x: number, y: number): PrintShape => ({
    fill: colors.ink,
    letters: straightText(text, {
      align: TextAlign.LEFT,
      size: 4.3,
      style: LetterStyle.REGULAR,
      x,
      y,
    }),
  });
  const named = branches.flatMap(({ name }, index) => {
    const ink = branchInks[index % branchInks.length] ?? colors.neutral;
    const x = left + index * LEGEND_COLUMN;
    return [
      {
        path: roundLinePath([
          { x, y: LEGEND_TOP },
          { x: x + 9, y: LEGEND_TOP },
        ]),
        stroke: ink,
        width: 1.5,
      },
      { fill: ink, path: leafPath({ x: x + 4, y: LEGEND_TOP }, -0.8, 4) },
      written(name, x + 12, LEGEND_TOP + 1.4),
    ];
  });
  const hasWeak = links.some(({ mark }) => mark === LinkMark.WEAK);
  return hasWeak
    ? [
        ...named,
        {
          dash: [2, 1.6],
          path: `M${titleMiddle - 48} ${LEGEND_TOP + 10}h12`,
          stroke: colors.neutral,
          width: 1,
        },
        written(printTexts.probableLegend, titleMiddle - 33, LEGEND_TOP + 11.4),
      ]
    : named;
}

function listShapes(
  tile: ListTile,
  { middle, top }: TilePlace,
  rootId: string,
): ReadonlyArray<PrintShape> {
  const { entries, scale, title, width } = tile;
  const start = middle - width / 2;
  const lineAt = (line: number): number => top + (listSizes.first + line * listSizes.line) * scale;
  const nameStyle = { size: listSizes.name * scale, style: LetterStyle.REGULAR };
  const dateStyle = { size: listSizes.date * scale, style: LetterStyle.ITALIC };
  const names = entries.map(({ left, line, name }) =>
    straightText(name, { ...nameStyle, align: TextAlign.LEFT, x: start + left, y: lineAt(line) }),
  );
  const dates = entries.map(({ dateLeft, dates: text, line }) =>
    straightText(text, {
      ...dateStyle,
      align: TextAlign.LEFT,
      x: start + dateLeft,
      y: lineAt(line),
    }),
  );
  const headingLetters = straightText(title, {
    size: listSizes.title * scale,
    style: LetterStyle.ITALIC,
    x: middle,
    y: top + 2.7 * scale,
  });
  const chosen = entries.flatMap(({ dateLeft, id, left, line }) => {
    const corner = { x: start + left - 1, y: lineAt(line) - 3.6 * scale };
    const across = dateLeft - left + 1;
    return id === rootId
      ? [
          {
            fill: colors.chosen,
            path: rectanglePath(corner.x, corner.y, across, listSizes.line * scale),
          },
        ]
      : [];
  });
  return [
    ...chosen,
    { fill: colors.quiet, letters: headingLetters },
    { fill: colors.ink, letters: names.flat() },
    { fill: colors.quiet, letters: dates.flat() },
  ];
}

function peopleIn({ blocks }: FamilyRow): ReadonlyArray<string> {
  return blocks.flatMap(({ tiles }) =>
    tiles.flatMap(({ tile }) => {
      const listed = (listOfTile(tile)?.entries ?? []).map(({ id }) => id);
      return [personOfTile(tile)?.id ?? [], listed].flat();
    }),
  );
}

function personInks(): (id: string) => string {
  const branches = family().branches.map(({ basePeople }, index) => ({
    ancestors: new Set(basePeople.flatMap((id) => [...ancestorDepths(id).keys()])),
    ink: branchInks[index % branchInks.length] ?? colors.neutral,
  }));
  const { startPersonId } = family();
  return (id) => {
    if (id === startPersonId) {
      return colors.neutral;
    }
    for (const relative of ancestorDepths(id).keys()) {
      const branch = branches.find(({ ancestors }) => ancestors.has(relative));
      if (branch != null) {
        return branch.ink;
      }
    }
    return colors.neutral;
  };
}

function personShapes(
  tile: PersonTile,
  { middle, top }: TilePlace,
  rootId: string,
  ink: string,
): ReadonlyArray<PrintShape> {
  const { below, dates, id, lines, size } = tile;
  const first = top + size * 0.72;
  const names = lines.map((line, index) =>
    straightText(line, {
      size,
      style: LetterStyle.REGULAR,
      x: middle,
      y: first + index * size * NAME_LINE,
    }),
  );
  const dateLetters = straightText(dates, {
    size: size * DATE_SCALE,
    style: LetterStyle.ITALIC,
    x: middle,
    y: first + (lines.length * NAME_LINE - 0.06) * size,
  });
  const height = tileHeight(tile);
  const listTop = below == null ? 0 : top + height - listHeight(below);
  const middleHeight = top + height / 2 - 0.6;
  const halo = ellipsePath({ x: middle, y: middleHeight }, tile.width / 2 + 5, height / 2 + 4);
  return [
    id === rootId ? { fill: colors.chosen, path: halo } : [],
    { fill: colors.ink, letters: names.flat() },
    { fill: ink, letters: dateLetters },
    below == null ? [] : listShapes(below, { middle, top: listTop }, rootId),
  ].flat();
}

function ringsPath({ scale, x, y }: UnionPlace): string {
  const radius = printedRings.radius * scale;
  const gap = printedRings.gap * scale;
  return [-gap, gap].map((offset) => ellipsePath({ x: x + offset, y }, radius, radius)).join('');
}

function rowShapes(
  { blocks, top }: FamilyRow,
  rootId: string,
  inkOf: (id: string) => string,
): ReadonlyArray<PrintShape> {
  return blocks.flatMap(({ tiles, x }) =>
    tiles.flatMap(({ middle, tile }, index) => {
      const next = tiles[index + 1];
      const person = personOfTile(tile);
      const nextPerson = next == null ? null : personOfTile(next.tile);
      const place = { middle: x + middle, top };
      const list = listOfTile(tile);
      if (person == null) {
        return list == null ? [] : listShapes(list, place, rootId);
      }
      const own = personShapes(person, place, rootId, inkOf(person.id));
      if (next == null || nextPerson == null || !isCouple(person.id, nextPerson.id)) {
        return own;
      }
      const seam = (middle + tile.width / 2 + next.middle - next.tile.width / 2) / 2;
      const sign = { scale: person.scale, x: x + seam, y: top + 4.2 };
      const ink = unionInk(unionLevel(person.id, nextPerson.id));
      const kind = unionKind(person.id, nextPerson.id);
      return [own, unionShape(kind, sign, ink), unionWord(kind, sign)].flat();
    }),
  );
}

function unionLegend(titleMiddle: number): ReadonlyArray<PrintShape> {
  const y = LEGEND_TOP + 20;
  const entries = [
    { ink: unionInks.certain, kind: UnionKind.MARRIED },
    { ink: unionInks.unsure, kind: UnionKind.UNMARRIED },
  ] as const;
  return entries.flatMap(({ ink, kind }, index) => {
    const x = titleMiddle - 44 + index * UNION_LEGEND_COLUMN;
    const place = { align: TextAlign.LEFT, size: 4.3, style: LetterStyle.REGULAR };
    const words = straightText(printTexts.unionLegend[kind], { ...place, x: x + 6, y: y + 1.4 });
    return [unionShape(kind, { scale: 1, x, y }, ink), { fill: colors.ink, letters: words }];
  });
}

function unionInk(level: LinkLevel | null): string {
  return level == null || level === LinkLevel.PROBABLE ? unionInks.unsure : unionInks.certain;
}

function unionShape(kind: UnionKind, place: UnionPlace, ink: string): PrintShape {
  const line = { stroke: ink, width: 0.42 };
  switch (kind) {
    case UnionKind.MARRIED:
      return { ...line, path: ringsPath(place) };
    case UnionKind.SEPARATED:
      return { ...line, path: ringsPath(place) };
    case UnionKind.UNMARRIED:
      return { ...line, path: `M${place.x - 2} ${place.y}h4` };
  }
}

function unionWord(kind: UnionKind, { scale, x, y }: UnionPlace): ReadonlyArray<PrintShape> {
  const size = unionWordSizes.name * scale;
  const bottom = y - (printedRings.radius + 0.9) * scale;
  const style = { size, style: LetterStyle.ITALIC, x, y: bottom };
  switch (kind) {
    case UnionKind.MARRIED:
      return [];
    case UnionKind.SEPARATED:
      return [{ fill: colors.ink, letters: straightText(treeCopy.separatedSign, style) }];
    case UnionKind.UNMARRIED:
      return [];
  }
}

function textSizes({ rows }: FamilyLayout): TextSizes {
  const tiles = rows.flatMap(({ blocks }) => blocks.flatMap((block) => block.tiles));
  const sizes = tiles.flatMap(({ tile }) => [
    personOfTile(tile)?.size ?? Infinity,
    listSizes.name * (listOfTile(tile)?.scale ?? Infinity),
  ]);
  const people = new Set(rows.flatMap((row) => peopleIn(row)));
  return { personCount: people.size, smallest: least(sizes) };
}

function titleShapes(titleMiddle: number): ReadonlyArray<PrintShape> {
  const names = family().branches.map(({ name }) => name);
  const half = Math.ceil(names.length / 2);
  const lines = [names.slice(0, half), names.slice(half)].filter(({ length }) => length > 0);
  return [
    brandTreeShapes(
      { scale: 0.105, x: titleMiddle - 52.5, y: 34 },
      { foliage: '#3f7d50', trunk: '#7a5526' },
    ),
    wordmarkShape({ scale: 0.078, x: titleMiddle, y: 112 }, colors.title),
    lines.map((lineNames, index) => ({
      fill: '#4a3320',
      letters: straightText(printTexts.branchLine(lineNames, ''), {
        size: 8.6,
        spacing: 2.2,
        style: LetterStyle.REGULAR,
        x: titleMiddle,
        y: 218 + index * 12,
      }),
    })),
  ].flat();
}

type TextSizes = { personCount: number; smallest: number };

type TilePlace = { middle: number; top: number };

type UnionPlace = { scale: number; x: number; y: number };

import type { ScreenSize } from '#source/client/scenes/camera/camera';
import type { DotChapter, DotGroup } from '#source/client/scenes/family-dots/dot-chapters';
import { greatest } from '#source/domain/extremes';

const BAND_SPACING_SHARE = 0.95;
const CENTER = 0.5;
const DOT_SHARE = 0.56;
const DOUBLE = 2;
const EDGE_IN_PIXELS = 12;
const GOLDEN_ANGLE_IN_RADIANS = 2.4;
const LABEL_HEIGHT_IN_PIXELS = 40;
const LARGEST_SPACING_IN_PIXELS = 7;
const LEAST_COLUMN_IN_PIXELS = 112;
const SPACING_STEP_IN_PIXELS = 0.1;
const UNKNOWN_SHARE = 0.16;
const spacings = Array.from(
  { length: 70 },
  (_spacing, order) => LARGEST_SPACING_IN_PIXELS - order * SPACING_STEP_IN_PIXELS,
);

export function dotLayout({ groups }: DotChapter, size: ScreenSize): ReadonlyArray<PlacedGroup> {
  const known = groups.filter(({ isUnknown }) => !isUnknown);
  const unknown = groups.filter(({ isUnknown }) => isUnknown);
  const bandHeight =
    unknown.length === 0 ? 0 : size.height * UNKNOWN_SHARE + LABEL_HEIGHT_IN_PIXELS;
  const room = { height: size.height - bandHeight, width: size.width };
  return [
    clustersIn(known, room),
    unknown.map((group) => bandOf(group, { bandHeight, size })),
  ].flat();
}

function bandOf(group: DotGroup, { bandHeight, size }: BandRoom): PlacedGroup {
  const width = size.width - EDGE_IN_PIXELS * DOUBLE;
  const height = bandHeight - LABEL_HEIGHT_IN_PIXELS;
  const spacing = Math.min(
    LARGEST_SPACING_IN_PIXELS,
    Math.sqrt((width * height) / group.ids.length) * BAND_SPACING_SHARE,
  );
  const columnCount = Math.max(1, Math.floor(width / spacing));
  const top = size.height - bandHeight;
  return {
    dots: group.ids.map((id, order) => ({
      id,
      x: EDGE_IN_PIXELS + ((order % columnCount) + CENTER) * spacing,
      y: top + LABEL_HEIGHT_IN_PIXELS + (Math.floor(order / columnCount) + CENTER) * spacing,
    })),
    group,
    label: { x: size.width * CENTER, y: top + LABEL_HEIGHT_IN_PIXELS * CENTER },
    radius: spacing * DOT_SHARE * CENTER,
  };
}

function clusterOf(group: DotGroup, { center, spacing }: ClusterPlace): PlacedGroup {
  const reach = unitReach(group) * spacing;
  return {
    dots: group.ids.map((id, order) => {
      const distance = spacing * Math.sqrt(order);
      const angle = order * GOLDEN_ANGLE_IN_RADIANS;
      return {
        id,
        x: center.x + Math.cos(angle) * distance,
        y: center.y + Math.sin(angle) * distance,
      };
    }),
    group,
    label: { x: center.x, y: center.y + reach + LABEL_HEIGHT_IN_PIXELS * CENTER },
    radius: spacing * DOT_SHARE,
  };
}

function clustersIn(groups: ReadonlyArray<DotGroup>, room: ScreenSize): ReadonlyArray<PlacedGroup> {
  const grids = Array.from({ length: 4 }, (_grid, order) =>
    gridOf(groups, { columnCount: order + 1, room }),
  );
  const spacing = greatest(grids.map((grid) => grid.spacing));
  const rows = grids.find((grid) => grid.spacing === spacing)?.rows ?? [];
  const placed: PlacedGroup[] = [];
  const gapHeight = spareRoom(
    room.height,
    rows.map((row) => rowHeight(row, spacing)),
  );
  let top = gapHeight;
  for (const row of rows) {
    const y = top + greatest(row.map((group) => unitReach(group))) * spacing;
    const gapWidth = spareRoom(
      room.width,
      row.map((group) => columnWidth(group, spacing)),
    );
    let left = gapWidth;
    for (const group of row) {
      const width = columnWidth(group, spacing);
      placed.push(clusterOf(group, { center: { x: left + width * CENTER, y }, spacing }));
      left += width + gapWidth;
    }
    top += rowHeight(row, spacing) + gapHeight;
  }
  return placed;
}

function columnWidth(group: DotGroup, spacing: number): number {
  const label = group.name.length === 0 ? 0 : LEAST_COLUMN_IN_PIXELS;
  return Math.max(label, unitReach(group) * spacing * DOUBLE);
}

function fits(rows: GridRows, spacing: number, { height, width }: ScreenSize): boolean {
  const widest = greatest(
    rows.map((row) => total(row.map((group) => columnWidth(group, spacing)))),
  );
  const tall = total(rows.map((row) => rowHeight(row, spacing)));
  return tall <= height - EDGE_IN_PIXELS && widest <= width - EDGE_IN_PIXELS * DOUBLE;
}

function gridOf(groups: ReadonlyArray<DotGroup>, { columnCount, room }: GridRoom): Grid {
  const rows = Array.from({ length: Math.ceil(groups.length / columnCount) }, (_row, order) =>
    groups.slice(order * columnCount, (order + 1) * columnCount),
  );
  return { rows, spacing: spacings.find((spacing) => fits(rows, spacing, room)) ?? 0 };
}

function rowHeight(row: ReadonlyArray<DotGroup>, spacing: number): number {
  const isNamed = row.some(({ name }) => name.length > 0);
  const reach = greatest(row.map((group) => unitReach(group))) * spacing;
  return reach * DOUBLE + (isNamed ? LABEL_HEIGHT_IN_PIXELS : 0);
}

function spareRoom(room: number, used: ReadonlyArray<number>): number {
  return (room - total(used)) / (used.length + 1);
}

function total(values: ReadonlyArray<number>): number {
  let sum = 0;
  for (const value of values) {
    sum += value;
  }
  return sum;
}

function unitReach({ ids }: DotGroup): number {
  return Math.sqrt(ids.length) + DOT_SHARE;
}

type BandRoom = { bandHeight: number; size: ScreenSize };

type ClusterPlace = { center: DotPlace; spacing: number };

type DotOwner = { id: string };

type DotPlace = { x: number; y: number };

type Grid = { rows: GridRows; spacing: number };

type GridRoom = { columnCount: number; room: ScreenSize };

type GridRows = ReadonlyArray<ReadonlyArray<DotGroup>>;

type PlacedDot = DotOwner & DotPlace;

export type PlacedGroup = PlacedPeople & PlacedShape;

type PlacedPeople = { dots: ReadonlyArray<PlacedDot>; group: DotGroup };

type PlacedShape = { label: DotPlace; radius: number };

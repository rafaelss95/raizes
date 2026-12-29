import type { TreeArea } from '#source/client/controls/drawer-space';
import type { FanRow, FanSector, FanShape } from '#source/client/tree/fan/fan-geometry';
import type { Layout, LayoutPosition } from '#source/client/tree/layout-types';
import { treeArea } from '#source/client/controls/drawer-space';
import { personOf } from '#source/client/family/family-store';
import { fanShape, rootPosition, rowSectors } from '#source/client/tree/fan/fan-geometry';
import { LayoutMode } from '#source/client/tree/layout-types';

const GRANDPARENT_RING = 2;
const MAXIMUM_ROWS = 7;
const MINIMUM_ROWS = 4;

export function fanLayout(rootId: string): FanLayout {
  const rows = ancestorRows([[rootId]]);
  const area = treeArea();
  const shape = fanShape(area, rows.length - 1);
  const sectors = rows
    .slice(1)
    .flatMap((row, index) => rowSectors(row, index + 1, rows[index] ?? [], shape));
  const known = sectors.flatMap(({ childId, id, x, y }) =>
    childId == null || id == null ? [] : [{ childId, id, position: { x, y } }],
  );
  return {
    ...shape,
    edges: known.map(({ childId, id }) => ({ child: childId, isCollateral: false, parent: id })),
    grandparents: rows[GRANDPARENT_RING] ?? [],
    measuredSize: sizeText(area),
    mode: LayoutMode.FAN,
    personIds: [rootId, ...known.map(({ id }) => id)],
    positions: new Map<string, LayoutPosition>([
      [rootId, rootPosition(shape)],
      ...known.map(({ id, position }): [string, LayoutPosition] => [id, position]),
    ]),
    sectors,
  };
}

export function sizeText({ height, width }: TreeArea): string {
  return `${Math.round(width)}x${Math.round(height)}`;
}

export function ancestorRows(rows: ReadonlyArray<FanRow>): ReadonlyArray<FanRow> {
  const next = (rows.at(-1) ?? []).flatMap((id) => {
    const child = id == null ? null : personOf(id);
    return [child?.father ?? null, child?.mother ?? null];
  });
  const isLast = rows.length >= MINIMUM_ROWS && next.every((id) => id == null);
  return isLast || rows.length === MAXIMUM_ROWS ? rows : ancestorRows([...rows, next]);
}

type FanContent = { grandparents: FanRow; measuredSize: string; sectors: ReadonlyArray<FanSector> };

export type FanLayout = FanContent & FanShape & Layout;

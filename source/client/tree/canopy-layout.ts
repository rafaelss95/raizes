import type { Reach } from '#source/client/app/view-state';
import type { PlacedScope } from '#source/client/tree/ancestor-hosts';
import type {
  CanopyItem,
  CanopyLayout,
  PersonCluster,
  PlacedPerson,
  Union,
  Vacancy,
} from '#source/client/tree/canopy-types';
import { treeFilterKey } from '#source/client/controls/tree-matches';
import { coupleIds, parentIds, siblingsWithoutParents } from '#source/client/family/relatives';
import { areParentsApart, unionKind } from '#source/client/family/union-kind';
import { ancestorHosts } from '#source/client/tree/ancestor-hosts';
import { relativesBlock } from '#source/client/tree/canopy-ancestors';
import { canopyBuds } from '#source/client/tree/canopy-buds';
import { isGrouped, isPerson, isRootRole, moveItems } from '#source/client/tree/canopy-items';
import { canopyEdges, canopyLimbs } from '#source/client/tree/canopy-limbs';
import { cardSize, groundHeight } from '#source/client/tree/canopy-measures';
import { canopyScope, shownSiblings } from '#source/client/tree/canopy-scope';
import { itemsOf } from '#source/client/tree/canopy-siblings';
import { forgetBudsOfOtherFilters } from '#source/client/tree/canopy-store';
import { CanopySide, CardSetting, ItemKind, PersonRole } from '#source/client/tree/canopy-types';
import { framedIds } from '#source/client/tree/couples';
import { LayoutMode } from '#source/client/tree/layout-types';
import { itemsPlacedOnce } from '#source/client/tree/placed-once';

const FOLIAGE_MARGIN_IN_PIXELS = 70;
const FURTHEST_RELATIVE = 8;

export function canopyLayout(
  rootId: string,
  reach: Reach,
  branches: ReadonlyArray<string>,
): CanopyLayout {
  forgetBudsOfOtherFilters([rootId, reach, branches.join(','), treeFilterKey()].join('|'));
  const filters = canopyScope({ branches, reach, rootId });
  const scope = { ...filters, hosts: ancestorHosts(filters) };
  const climb = { direction: -1, id: rootId, level: 0, role: PersonRole.ROOT };
  const items = itemsPlacedOnce(scope, (places) => itemsOf(relativesBlock(places, climb)));
  const placedPeople = items.filter((item) => isPerson(item));
  const placedById = new Map(placedPeople.map((placed) => [placed.id, placed]));
  setSides(scope, placedPeople, placedById);
  const boxes = items.filter((item): item is PersonCluster => item.kind === ItemKind.CLUSTER);
  const unions = unionsOf(placedPeople, placedById);
  const buds = canopyBuds(scope, placedPeople, placedById, framedIds(unions, placedById));
  const limbs = canopyLimbs(scope, { boxes, placedById, placedPeople });
  const bounds = boundsOf(items);
  moveItems(items, -bounds.left, -bounds.top);
  for (const bud of buds) {
    bud.x -= bounds.left;
    bud.y -= bounds.top;
  }
  for (const limb of limbs) {
    limb.points = limb.points.map(({ x, y }) => ({ x: x - bounds.left, y: y - bounds.top }));
  }
  return {
    boxes,
    buds,
    edges: canopyEdges(placedPeople, placedById),
    groundY: cardSize.height + groundHeight() - bounds.top,
    limbs,
    mode: LayoutMode.CANOPY,
    personIds: placedPeople.map((placed) => placed.id),
    placedPeople,
    positions: new Map(
      placedPeople.map(({ id, x, y }) => [id, { x: x - cardSize.width / 2, y }] as const),
    ),
    unions,
    vacancies: items.filter((item): item is Vacancy => item.kind === ItemKind.VACANCY),
    worldHeight: bounds.bottom - bounds.top,
    worldWidth: bounds.right - bounds.left,
  };
}

function boundsOf(items: ReadonlyArray<CanopyItem>): Bounds {
  return {
    bottom: Math.max(
      cardSize.height + groundHeight() + 40,
      ...items.map((item) => item.y + item.height + 36),
    ),
    left: Math.min(...items.map((item) => item.x - item.width / 2)) - FOLIAGE_MARGIN_IN_PIXELS,
    right: Math.max(...items.map((item) => item.x + item.width / 2)) + FOLIAGE_MARGIN_IN_PIXELS,
    top: Math.min(...items.map((item) => item.y)) - 90,
  };
}

function hasFoliage(
  { ownerId, role }: PlacedPerson,
  rootId: string,
  owner?: PlacedPerson,
): boolean {
  const isBelow = role === PersonRole.DESCENDANT || isRootRole(role);
  const isBesideRoot = ownerId === rootId || owner?.role === PersonRole.DESCENDANT;
  return !isBelow && !(role === PersonRole.PARTNER && isBesideRoot);
}

function setSides(
  scope: PlacedScope,
  placedPeople: ReadonlyArray<PlacedPerson>,
  placedById: ReadonlyMap<string, PlacedPerson>,
): void {
  const { rootId } = scope;
  const ofRoot = shownSiblings(scope, rootId);
  for (const placed of placedPeople) {
    const isBesideRoot = isGrouped(placed) ? ofRoot.includes(placed.id) : placed.level === 0;
    const isRootSibling = placed.role === PersonRole.COLLATERAL && isBesideRoot;
    placed.side = isRootSibling ? CanopySide.ROOT : sideOf(placed, placedById);
    if (!isGrouped(placed) && !hasFoliage(placed, rootId, placedById.get(placed.ownerId ?? ''))) {
      placed.setting = CardSetting.BARE;
    }
  }
}

function sideOf(
  { id, ownerId, role }: PlacedPerson,
  placedById: ReadonlyMap<string, PlacedPerson>,
  distance = 0,
): CanopySide {
  const sideOfNearest = (ids: ReadonlyArray<string>): CanopySide => {
    const nearest = placedById.get(ids.find((relative) => placedById.has(relative)) ?? '');
    return nearest == null || distance > FURTHEST_RELATIVE
      ? CanopySide.ROOT
      : sideOf(nearest, placedById, distance + 1);
  };
  const kin = [parentIds(id), siblingsWithoutParents(id)].flat();
  switch (role) {
    case PersonRole.COLLATERAL:
      return sideOfNearest(kin);
    case PersonRole.DESCENDANT:
      return CanopySide.ROOT;
    case PersonRole.FATHER:
      return CanopySide.FATHER;
    case PersonRole.GRANDCHILD:
      return sideOfNearest(kin);
    case PersonRole.MOTHER:
      return CanopySide.MOTHER;
    case PersonRole.PARTNER:
      return sideOfNearest([ownerId ?? '']);
    case PersonRole.ROOT:
      return CanopySide.ROOT;
  }
}

function unionsOf(
  placedPeople: ReadonlyArray<PlacedPerson>,
  placedById: ReadonlyMap<string, PlacedPerson>,
): ReadonlyArray<Union> {
  return placedPeople.flatMap(({ id }) =>
    coupleIds(id).flatMap((partner) => {
      const [firstId] = [id, partner].toSorted();
      return placedById.has(partner) && firstId === id && !areParentsApart(id, partner)
        ? [{ firstId: id, kind: unionKind(id, partner), secondId: partner }]
        : [];
    }),
  );
}

type Bounds = { bottom: number; left: number; right: number; top: number };

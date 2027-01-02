import type { CanopyItem, PersonCluster } from '#source/client/tree/canopy-types';
import type { LayoutScope } from '#source/client/tree/placed-once';
import { withTwinsTogether } from '#source/client/family/twins';
import { areParentsApart } from '#source/client/family/union-kind';
import {
  clearanceBetween,
  isPerson,
  moveItems,
  placedPerson,
} from '#source/client/tree/canopy-items';
import {
  cardSize,
  isLinesView,
  isMiniLevel,
  itemGaps,
  levelTop,
  miniCardSize,
} from '#source/client/tree/canopy-measures';
import {
  isLimbOpen,
  isWithoutFamily,
  shownChildren,
  shownPartners,
} from '#source/client/tree/canopy-scope';
import { CardSetting, ItemKind, LimbKind, PersonRole } from '#source/client/tree/canopy-types';
import { coupleGap } from '#source/client/tree/couple-gap';
import { claimedPartners, claimedRelatives, isFree } from '#source/client/tree/placed-once';
import { greatest, least } from '#source/domain/extremes';

const LARGEST_LOOSE_FAMILY = 4;

export function familyItems(scope: LayoutScope, unit: FamilyUnit): ReadonlyArray<CanopyItem> {
  const { direction, drop = 0, id, level, role } = unit;
  const isDescendant = role === PersonRole.DESCENDANT;
  const y = levelTop(level) + drop;
  const besidePartners = claimedPartners(scope, shownPartners(scope, id));
  const partners = besidePartners.map((partner, index) =>
    placedPerson(
      {
        id: partner,
        level,
        role: PersonRole.PARTNER,
        x: direction * partnerX(id, partner, { index, level }),
      },
      { ownerId: id, y },
    ),
  );
  const couple = [placedPerson({ id, level, role, x: 0 }, { y }), ...partners];
  const isOpen =
    shownChildren(scope, id).some((child) => isFree(scope, child)) &&
    isLimbOpen(scope, LimbKind.CHILDREN, id, isDescendant ? -1 : level + 1);
  const childRole = isDescendant ? PersonRole.DESCENDANT : PersonRole.GRANDCHILD;
  if (!isOpen) {
    return couple;
  }
  const below = generationBelow(scope, { drop, id, level, role: childRole });
  const [onlyPartner] = partners;
  moveItems(below, partners.length === 1 && onlyPartner != null ? onlyPartner.x / 2 : 0);
  return [couple, below].flat();
}

export function generationBelow(
  scope: LayoutScope,
  { drop, id, level, role }: Generation,
): ReadonlyArray<CanopyItem> {
  const children = withTwinsTogether(claimedRelatives(scope, shownChildren(scope, id)));
  const isLargeFamily = children.length > LARGEST_LOOSE_FAMILY;
  if (isLargeFamily && children.every((child) => isWithoutFamily(scope, child))) {
    return personCluster({ ids: children, ownerId: id, role, y: levelTop(level - 1) + drop });
  }
  const lineItems: CanopyItem[] = [];
  for (const child of children) {
    const added = familyItems(scope, { direction: 1, drop, id: child, level: level - 1, role });
    moveItems(
      added,
      clearanceBetween(lineItems, added, 0, () => itemGaps.card),
    );
    lineItems.push(...added);
  }
  const centers = lineItems.flatMap((item) =>
    isPerson(item) && children.includes(item.id) ? [item.x] : [],
  );
  moveItems(lineItems, -(least(centers) + greatest(centers)) / 2);
  return lineItems;
}

export function personCluster({ ids, ownerId, role, y }: ClusterPlace): ReadonlyArray<CanopyItem> {
  const columnCount = clusterColumnCount(ids.length);
  const rowCount = Math.ceil(ids.length / columnCount);
  const isFrameless = ids.length === 1 && !isLinesView();
  const margin = isFrameless ? 0 : 14;
  const stepX = cardSize.width + 6;
  const stepY = cardSize.height + 8;
  const leaves = ids.map((id, index) => {
    const row = Math.floor(index / columnCount);
    const inRow = row === rowCount - 1 ? ids.length - row * columnCount : columnCount;
    const x = ((index % columnCount) - (inRow - 1) / 2) * stepX;
    return placedPerson(
      { id, level: 0, role, x },
      { height: cardSize.height, setting: CardSetting.GROUPED, y: y + margin + row * stepY },
    );
  });
  const frame: PersonCluster = {
    height: isFrameless ? cardSize.height : rowCount * stepY + 22,
    ids,
    isFrameless,
    kind: ItemKind.CLUSTER,
    ownerId,
    width: isFrameless ? cardSize.width : columnCount * stepX + 18,
    x: 0,
    y,
  };
  return [frame, ...leaves];
}

export function partnerX(id: string, partner: string, { index, level }: PartnerPlace): number {
  const apart = areParentsApart(id, partner) ? itemGaps.card : 0;
  const { width } = isMiniLevel(level) ? miniCardSize : cardSize;
  const step = width + coupleGap(id, partner, level);
  const distance = (Math.floor(index / 2) + 1) * step + apart;
  return index % 2 === 0 ? distance : -distance;
}

function clusterColumnCount(personCount: number): number {
  if (personCount <= LARGEST_LOOSE_FAMILY) {
    return personCount;
  }
  return personCount <= 6 ? 3 : 4;
}

type ClusterPlace = { ids: ReadonlyArray<string>; ownerId: string; role: PersonRole; y: number };

type FamilyUnit = { direction: number; drop?: number; id: string; level: number; role: PersonRole };

type Generation = { drop: number; id: string; level: number; role: PersonRole };

type PartnerPlace = { index: number; level: number };

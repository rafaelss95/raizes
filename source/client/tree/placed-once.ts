import type { PlacedScope } from '#source/client/tree/ancestor-hosts';
import type { CanopyItem } from '#source/client/tree/canopy-types';
import { siblingsWithoutParents } from '#source/client/family/relatives';
import { openParents, siblingsBeside } from '#source/client/tree/ancestor-hosts';
import { isPerson } from '#source/client/tree/canopy-items';
import { isLimbOpen, shownPartners } from '#source/client/tree/canopy-scope';
import { LimbKind, PersonRole } from '#source/client/tree/canopy-types';

export function claimedPartners(
  scope: LayoutScope,
  partners: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const { kin, places } = scope;
  const free = partners.filter(
    (partner) => !kin.has(partner) && !places.partners.has(partner) && isFree(scope, partner),
  );
  for (const partner of free) {
    places.partners.add(partner);
  }
  return free;
}

export function claimedRelatives(
  scope: LayoutScope,
  relatives: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const free = relatives.filter((relative) => isFree(scope, relative));
  for (const relative of free) {
    scope.places.relatives.add(relative);
  }
  return free;
}

export function isFree({ places }: LayoutScope, id: string): boolean {
  return !places.relatives.has(id);
}

export function itemsPlacedOnce(
  scope: PlacedScope,
  place: (scope: LayoutScope) => ReadonlyArray<CanopyItem>,
): ReadonlyArray<CanopyItem> {
  const draftItems = place(layoutScope(scope, new Set()));
  const kin = draftItems.flatMap((item) =>
    isPerson(item) && item.role !== PersonRole.PARTNER ? [item.id] : [],
  );
  return place(layoutScope(scope, new Set(kin)));
}

function layoutScope(scope: PlacedScope, kin: ReadonlySet<string>): LayoutScope {
  const { hosts, rootId } = scope;
  const relatives = new Set([rootId, [...hosts.keys()], shownPartners(scope, rootId)].flat());
  const siblingRows = new Map<string, ReadonlyArray<string>>();
  for (const id of [rootId, ...hosts.keys()]) {
    const row = siblingRow(scope, id).filter((sibling) => !relatives.has(sibling));
    siblingRows.set(id, row);
    for (const sibling of row) {
      relatives.add(sibling);
    }
  }
  return { ...scope, kin, places: { partners: new Set(), relatives }, siblingRows };
}

function siblingRow(scope: PlacedScope, id: string): ReadonlyArray<string> {
  const level = scope.hosts.get(id)?.level ?? 0;
  const hasSiblings =
    openParents(scope, id, level).length > 0 || siblingsWithoutParents(id).length > 0;
  return hasSiblings && isLimbOpen(scope, LimbKind.SIBLINGS, id, level)
    ? siblingsBeside(scope, id)
    : [];
}

type ClaimedPlaces = { partners: Set<string>; relatives: Set<string> };

type LayoutClaims = {
  kin: ReadonlySet<string>;
  places: ClaimedPlaces;
  siblingRows: ReadonlyMap<string, ReadonlyArray<string>>;
};

export type LayoutScope = LayoutClaims & PlacedScope;

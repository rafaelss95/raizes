import type { LinkLevel } from '#source/client/family/link-level';

export enum ViewId {
  CANOPY = 'canopy',
  FAMILY = 'family',
  FAN = 'fan',
  GENERATIONS = 'generations',
  LINES = 'lines',
  MAP = 'map',
  TREE_3D = '3d',
}

export enum MapEra {
  EARLY_CENTURY = '1901-1950',
  NINETEENTH_CENTURY = '1801-1900',
  OLDEST = 'until-1800',
  RECENT = 'since-1951',
}

export enum MapSheetKind {
  OFF_MAP = 'off-map',
  PLACE = 'place',
  PLACES = 'places',
  ROUTE = 'route',
}

export enum Reach {
  COMPLETE = 'complete',
  DIRECT = 'direct',
  GREAT_UNCLES = 'greatUncles',
  SIBLINGS = 'siblings',
}

export const viewState: ViewState = {
  branches: [],
  confirmations: [],
  focusedId: null,
  legendFilter: null,
  mapEras: null,
  mapSheet: null,
  reach: Reach.DIRECT,
  rootId: '',
  selectedId: null,
  view: ViewId.CANOPY,
};

export type MapSheet = { id: string; kind: MapSheetKind };

export type ViewState = {
  branches: ReadonlyArray<string>;
  confirmations: ReadonlyArray<LinkLevel>;
  focusedId: string | null;
  legendFilter: string | null;
  mapEras: ReadonlyArray<MapEra> | null;
  mapSheet: MapSheet | null;
  reach: Reach;
  rootId: string;
  selectedId: string | null;
  view: ViewId;
};

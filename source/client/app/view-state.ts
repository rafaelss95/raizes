import type { LinkLevel } from '#source/client/family/link-level';
import type { TraitFilter } from '#source/client/family/person-traits';
import { anyTrait } from '#source/client/family/person-traits';

export enum ViewId {
  CANOPY = 'canopy',
  FAMILY = 'family',
  FAN = 'fan',
  GENERATIONS = 'generations',
  LINES = 'lines',
  MAP = 'map',
  TREE_3D = '3d',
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

export enum ProbablePeople {
  HIDDEN = 'hidden',
  SHOWN = 'shown',
}

export const viewState: ViewState = {
  branches: [],
  confirmations: [],
  focusedId: null,
  mapSheet: null,
  probablePeople: ProbablePeople.HIDDEN,
  reach: Reach.DIRECT,
  rootId: '',
  selectedId: null,
  traits: anyTrait,
  view: ViewId.CANOPY,
};

export type MapSheet = { id: string; kind: MapSheetKind };

export type ViewState = {
  branches: ReadonlyArray<string>;
  confirmations: ReadonlyArray<LinkLevel>;
  focusedId: string | null;
  mapSheet: MapSheet | null;
  probablePeople: ProbablePeople;
  reach: Reach;
  rootId: string;
  selectedId: string | null;
  traits: TraitFilter;
  view: ViewId;
};

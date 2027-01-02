import type { LinkLevel } from '#source/client/family/link-level';
import type { TraitFilter } from '#source/client/family/person-traits';
import { Store } from '#source/client/app/store';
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

export const viewChanges = new Store(0);
const startState: ViewState = {
  branches: [],
  confirmations: [],
  focusedId: null,
  mapSheet: null,
  reach: Reach.DIRECT,
  rootId: '',
  selectedId: null,
  traits: anyTrait,
  view: ViewId.CANOPY,
};
export const viewState = new Proxy(startState, {
  set: (state, name, value): boolean => {
    const isSet = Reflect.set(state, name, value);
    viewChanges.change(viewChanges.current() + 1);
    return isSet;
  },
});

export type MapSheet = { id: string; kind: MapSheetKind };

export type ViewState = {
  branches: ReadonlyArray<string>;
  confirmations: ReadonlyArray<LinkLevel>;
  focusedId: string | null;
  mapSheet: MapSheet | null;
  reach: Reach;
  rootId: string;
  selectedId: string | null;
  traits: TraitFilter;
  view: ViewId;
};

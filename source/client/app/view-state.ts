export enum ViewId {
  CANOPY = 'canopy',
  FAMILY = 'family',
  FAN = 'fan',
  GENERATIONS = 'generations',
  LINES = 'lines',
}

export enum Reach {
  COMPLETE = 'complete',
  DIRECT = 'direct',
  GREAT_UNCLES = 'greatUncles',
  SIBLINGS = 'siblings',
}

export const viewState: ViewState = {
  branches: [],
  focusedId: null,
  highlight: null,
  legendFilter: null,
  query: '',
  reach: Reach.DIRECT,
  rootId: '',
  selectedId: null,
  view: ViewId.CANOPY,
};

export type ViewState = {
  branches: ReadonlyArray<string>;
  focusedId: string | null;
  highlight: string | null;
  legendFilter: string | null;
  query: string;
  reach: Reach;
  rootId: string;
  selectedId: string | null;
  view: ViewId;
};

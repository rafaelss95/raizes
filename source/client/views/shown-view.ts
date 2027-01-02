import { viewState, ViewId } from '#source/client/app/view-state';

export function isFamilyView(): boolean {
  return viewState.view === ViewId.FAMILY;
}

export function isFanView(): boolean {
  return viewState.view === ViewId.FAN;
}

export function isFocusView(): boolean {
  return isFamilyView() || isTree3DView();
}

export function isGenerationsView(): boolean {
  return viewState.view === ViewId.GENERATIONS;
}

export function isMapView(): boolean {
  return viewState.view === ViewId.MAP;
}

export function isTree3DView(): boolean {
  return viewState.view === ViewId.TREE_3D;
}

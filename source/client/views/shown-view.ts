import { viewState, ViewId } from '#source/client/app/view-state';

export function isFamilyView(): boolean {
  return viewState.view === ViewId.FAMILY;
}

export function isFanView(): boolean {
  return viewState.view === ViewId.FAN;
}

export function isGenerationsView(): boolean {
  return viewState.view === ViewId.GENERATIONS;
}

export function isMapView(): boolean {
  return viewState.view === ViewId.MAP;
}

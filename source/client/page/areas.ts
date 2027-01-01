import { viewState, ViewId } from '#source/client/app/view-state';
import { elementOf } from '#source/client/page/dom';

export function isCanopyView(): boolean {
  return viewState.view === ViewId.CANOPY || viewState.view === ViewId.LINES;
}

export function isDrawingView(): boolean {
  return isCanopyView() || viewState.view === ViewId.FAN;
}

export function isReadingView(): boolean {
  return viewState.view === ViewId.FAMILY || viewState.view === ViewId.GENERATIONS;
}

export function readingPane(): HTMLElement {
  return elementOf('reading-pane', HTMLElement);
}

export function viewportElement(): HTMLElement {
  return elementOf('viewport', HTMLElement);
}

export function worldElement(): HTMLElement {
  return elementOf('world', HTMLElement);
}

import { updateAddress } from '#source/client/app/address';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { MapSheetKind, viewState, ViewId } from '#source/client/app/view-state';
import { releaseView } from '#source/client/controls/drawer-space';
import { contribute } from '#source/client/forms/contribution';
import {
  isCanopyView,
  isReadingView,
  readingPane,
  viewportElement,
} from '#source/client/page/areas';
import { elementOf } from '#source/client/page/dom';
import { chosenPersonId } from '#source/client/scenes/map/map-choice';
import { viewCopy } from '#source/client/texts/view-texts';
import { growTo } from '#source/client/tree/canopy';
import { captureFaces } from '#source/client/views/faces';
import { focusFamily, setFamilyFocus } from '#source/client/views/family-view';
import { setGenerationsPerson } from '#source/client/views/generations-view';
import {
  isFamilyView,
  isFanView,
  isGenerationsView,
  isMapView,
} from '#source/client/views/shown-view';
import { enterView } from '#source/client/views/view-motion';

const viewOrder = [
  ViewId.CANOPY,
  ViewId.FAMILY,
  ViewId.GENERATIONS,
  ViewId.FAN,
  ViewId.LINES,
  ViewId.MAP,
];

export function applyViewLayout(): void {
  const { view } = viewState;
  const views = elementOf('views', HTMLElement);
  elementOf('tab-tree', HTMLElement).dataset.view = view;
  elementOf('filters-drawer', HTMLElement).dataset.view = view;
  views.style.setProperty('--chosen-index', String(viewOrder.indexOf(view)));
  readingPane().hidden = !isReadingView();
  viewportElement().hidden = isReadingView() || isMapView();
  elementOf('family-map', HTMLElement).hidden = !isMapView();
  pageAction('updateFiltersBadge')();
  for (const button of views.querySelectorAll<HTMLElement>('.view-button')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  elementOf('hint', HTMLElement).textContent = isFanView() ? viewCopy.fanHint : viewCopy.treeHint;
}

export function startViewSwitch(): void {
  readingPane().addEventListener('click', followReadingClick);
  elementOf('views', HTMLElement).addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest<HTMLElement>('.view-button') : null;
    const view = viewOrder.find((id) => id === button?.dataset.view);
    if (view != null) {
      switchView(view);
    }
  });
}

export function storedView(): ViewId {
  const stored = storedText(StorageKey.VIEW);
  return viewOrder.find((view) => view === stored) ?? ViewId.CANOPY;
}

export function switchView(view: ViewId, isFlightSkipped = false): void {
  if (view === viewState.view) {
    return;
  }
  releaseView();
  const faces = isFlightSkipped ? null : captureFaces();
  const personId = personInFocus();
  viewState.view = view;
  storeText(StorageKey.VIEW, view);
  closePanel();
  keepInFocus(personId);
  applyViewLayout();
  pageAction('syncControls')();
  drawView(personId);
  if (!isGenerationsView()) {
    readingPane().scrollTop = 0;
  }
  updateAddress();
  enterView(faces);
  pageAction('updateFiltersBadge')();
}

function closePanel(): void {
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
}

function drawView(personId: string | null): void {
  pageAction('render')(true);
  if (personId != null && isCanopyView() && growTo(personId)) {
    pageAction('render')(true);
  }
}

function followReadingClick({ target }: MouseEvent): void {
  const element =
    target instanceof Element
      ? target.closest<HTMLElement>('[data-focus], [data-person-row], [data-suggest]')
      : null;
  if (element == null) {
    return;
  }
  const { focus, personRow, suggest } = element.dataset;
  if (focus != null) {
    focusFamily(focus);
  } else if (personRow != null) {
    pageAction('selectPerson')(personRow);
  } else if (suggest != null) {
    contribute(suggest);
  }
}

function keepInFocus(personId: string | null): void {
  setGenerationsPerson(isGenerationsView() ? personId : null);
  if (isFamilyView()) {
    setFamilyFocus(personId ?? viewState.rootId);
  }
  viewState.mapSheet =
    isMapView() && personId != null ? { id: personId, kind: MapSheetKind.ROUTE } : null;
}

function personInFocus(): string | null {
  const { focusedId, rootId, selectedId } = viewState;
  if (selectedId != null) {
    return selectedId;
  }
  if (isMapView()) {
    return chosenPersonId();
  }
  return isFamilyView() && focusedId !== rootId ? focusedId : null;
}

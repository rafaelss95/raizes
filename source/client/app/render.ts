import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { viewState, ViewId } from '#source/client/app/view-state';
import { renderCanopy } from '#source/client/tree/canopy';
import { updateHighlight } from '#source/client/tree/highlight';
import { renderFamily } from '#source/client/views/family-view';
import { highlightFanFamilies, renderFan } from '#source/client/views/fan-view';
import { renderGenerations } from '#source/client/views/generations-view';
import { isFanView } from '#source/client/views/shown-view';

export function highlightView(): void {
  if (isFanView()) {
    highlightFanFamilies();
  } else {
    updateHighlight();
  }
  updateAddress();
}

export function render(shouldRefit: boolean): void {
  switch (viewState.view) {
    case ViewId.CANOPY:
      renderCanopy(shouldRefit);
      break;
    case ViewId.FAMILY:
      renderFamily();
      break;
    case ViewId.FAN:
      renderFan(shouldRefit);
      break;
    case ViewId.GENERATIONS:
      renderGenerations();
      break;
    case ViewId.LINES:
      renderCanopy(shouldRefit);
      break;
    case ViewId.MAP:
      pageAction('renderMap')();
      break;
    case ViewId.TREE_3D:
      pageAction('renderTree3D')();
      break;
  }
  updateAddress();
}

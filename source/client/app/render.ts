import { updateAddress } from '#source/client/app/address';
import { viewState, ViewId } from '#source/client/app/view-state';
import { renderCanopy } from '#source/client/tree/canopy';
import { updateHighlight } from '#source/client/tree/highlight';
import { renderFamily } from '#source/client/views/family-view';
import { highlightSector, renderFan } from '#source/client/views/fan-view';
import { renderGenerations } from '#source/client/views/generations-view';

export function highlightView(): void {
  if (viewState.view === ViewId.FAN) {
    highlightSector();
  } else {
    updateHighlight();
  }
  updateAddress();
}

export function render(shouldRefit: boolean): void {
  switch (viewState.view) {
    case ViewId.CANOPY:
    case ViewId.LINES:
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
  }
  updateAddress();
}

import type { Visitor } from '#source/client/access/access-client';
import { callApi } from '#source/client/app/api-client';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { openWindows } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { showHint } from '#source/client/controls/messages';
import { TOUR_PATH } from '#source/infrastructure/wire-format';

const SEEN_TEXT = 'seen';
const expected: ExpectedVisitor = { visitor: null };

export function expectVisitor(visitor: Promise<Visitor> | null): void {
  expected.visitor = visitor;
}

export function rememberTour(): void {
  if (storedText(StorageKey.TOUR) == null) {
    storeText(StorageKey.TOUR, SEEN_TEXT);
    callApi(TOUR_PATH, { method: 'POST' }).catch(ignoreFailure);
  }
}

export function isLinkToView(): boolean {
  return storedText(StorageKey.OPENING) == null && viewState.view !== ViewId.CANOPY;
}

export function welcomeVisitor(): void {
  const { visitor } = expected;
  if (visitor == null || storedText(StorageKey.TOUR) != null) {
    showHint();
  } else {
    offerTour(visitor).catch(ignoreFailure);
  }
}

async function offerTour(visitor: Promise<Visitor>): Promise<void> {
  const { isNew } = await visitor;
  if (!isNew) {
    showHint();
  } else if (canShowTour()) {
    pageAction('openTour')();
  }
}

function canShowTour(): boolean {
  const { selectedId, view } = viewState;
  return openWindows().size === 0 && selectedId == null && view === ViewId.CANOPY;
}

type ExpectedVisitor = { visitor: Promise<Visitor> | null };

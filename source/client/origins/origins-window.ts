import '#source/client/styles/origins.css';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ancestorOrigins, findOrigin } from '#source/client/family/ancestor-origins';
import { originsHeadHtml, originsHtml, placeSections } from '#source/client/origins/origins-markup';
import { elementOf } from '#source/client/page/dom';
import { GrowingList, plainSection } from '#source/client/windows/growing-list';
import { closeSheet, listenToSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const sheet = { element: 'origins-modal', name: WindowName.ORIGINS };
const list = new GrowingList(() => elementOf('origins-body', HTMLElement));

export function startOrigins(): void {
  registerPageActions({ openOrigins });
  startSheet(sheet, openOrigins);
  listenToSheet(sheet, pressButton, () => Promise.resolve());
}

function openOrigins(key = ''): void {
  const origins = ancestorOrigins(viewState.rootId);
  const place = findOrigin(origins, key);
  elementOf('origins-head', HTMLElement).innerHTML = originsHeadHtml(place);
  list.draw(place == null ? [plainSection(originsHtml(origins))] : placeSections(place));
  showSheet(sheet, place?.key ?? '');
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { back, origin, personId } = dataset;
  if (personId != null) {
    closeSheet(sheet);
    pageAction('openPerson')(personId);
  } else if (origin != null || back != null) {
    openOrigins(origin);
  }
}

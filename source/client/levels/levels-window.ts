import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { levelsHtml } from '#source/client/levels/levels-markup';
import { elementOf } from '#source/client/page/dom';
import { showSheet, startSheet } from '#source/client/windows/sheet';

const sheet = { element: 'levels-modal', name: WindowName.LEVELS };

export function startLevels(): void {
  registerPageActions({ openLevels });
  startSheet(sheet, openLevels);
}

function openLevels(personId = ''): void {
  elementOf('levels-body', HTMLElement).innerHTML = levelsHtml(personId);
  showSheet(sheet, personId);
}

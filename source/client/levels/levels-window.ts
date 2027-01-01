import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { levelsHtml } from '#source/client/levels/levels-markup';
import { elementOf } from '#source/client/page/dom';

const sheet = { element: 'levels-modal', name: WindowName.LEVELS };

export function startLevels(): void {
  registerPageActions({ openLevels });
  startSheet(sheet, openLevels);
}

function openLevels(personId = ''): void {
  elementOf('levels-body', HTMLElement).innerHTML = levelsHtml(personId);
  showSheet(sheet, personId);
}

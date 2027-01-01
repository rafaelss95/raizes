import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { levelChangeList } from '#source/client/levels/level-changes-markup';
import { elementOf } from '#source/client/page/dom';
import { GrowingList } from '#source/client/windows/growing-list';
import { closeSheet, listenToSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const growing = new GrowingList(() => elementOf('level-changes-body', HTMLElement));
const sheet = { element: 'level-changes-modal', name: WindowName.LEVEL_CHANGES };

export function startLevelChanges(): void {
  registerPageActions({ openLevelChanges });
  startSheet(sheet, openLevelChanges);
  listenToSheet(
    sheet,
    ({ dataset: { person } }) => {
      if (person != null) {
        closeSheet(sheet);
        pageAction('openPerson')(person);
      }
    },
    () => Promise.resolve(),
  );
}

function openLevelChanges(): void {
  growing.draw(levelChangeList());
  showSheet(sheet);
  pageAction('seeNews')(WindowName.LEVEL_CHANGES);
}

import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { dayKey } from '#source/client/controls/menu';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { gedcomFile } from '#source/client/export/gedcom-file';
import { family, isGuest } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { exportContentsText, exportFileName } from '#source/client/texts/export-texts';

const GEDCOM_TYPE = 'text/vnd.familysearch.gedcom';
const sheet = { element: 'export-modal', name: WindowName.EXPORT };
const state = { address: '' };

export function startExport(): void {
  registerPageActions({ openExport });
  startSheet(sheet, openExport);
}

function openExport(): void {
  if (isGuest()) {
    return;
  }
  const today = new Date();
  const name = exportFileName(dayKey(today));
  const file = new File([gedcomFile(name, today)], name, { type: GEDCOM_TYPE });
  const saveLink = elementOf('export-save', HTMLAnchorElement);
  URL.revokeObjectURL(state.address);
  state.address = URL.createObjectURL(file);
  saveLink.href = state.address;
  saveLink.download = name;
  elementOf('export-contents', HTMLElement).textContent = exportContentsText(
    family().people.length,
  );
  showSheet(sheet);
}

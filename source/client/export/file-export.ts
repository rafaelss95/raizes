import { registerPageActions } from '#source/client/app/page-actions';
import { dayKey } from '#source/client/controls/day-key';
import { gedcomFile } from '#source/client/export/gedcom-file';
import { treeFile } from '#source/client/export/tree-file';
import { exportFileName } from '#source/client/texts/export-texts';

const GEDCOM_TYPE = 'text/vnd.familysearch.gedcom';

export function startFileExport(): void {
  registerPageActions({ showFileExport });
}

function showFileExport(): void {
  const today = new Date();
  const name = exportFileName(dayKey(today));
  treeFile.change({
    name,
    type: GEDCOM_TYPE,
    write: () => Promise.resolve(gedcomFile(name, today)),
  });
}

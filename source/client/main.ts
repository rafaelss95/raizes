import '#source/client/access/access-dialog.css';
import '#source/client/styles/main.css';
import { loadLinkedPersonId } from '#source/client/access/access-client';
import { startPage } from '#source/client/app/page';
import { loadFamilyChanges } from '#source/client/tree-changes/changes-client';

const [linkedPersonId, loadedChanges] = await Promise.all([
  loadLinkedPersonId(),
  loadFamilyChanges(),
]);
startPage(linkedPersonId, loadedChanges);

import '#source/client/access/access-dialog.css';
import '#source/client/styles/main.css';
import { loadVisitor } from '#source/client/access/access-client';
import { startPresence } from '#source/client/access/presence';
import { startPage } from '#source/client/app/page';
import { watchSessionEnd } from '#source/client/app/session-end';
import { loadFamilyChanges } from '#source/client/tree-changes/changes-client';

const visitor = loadVisitor();
watchSessionEnd(visitor);
const [{ linkedPersonId }, loadedChanges] = await Promise.all([visitor, loadFamilyChanges()]);
startPage(linkedPersonId, loadedChanges);
startPresence();

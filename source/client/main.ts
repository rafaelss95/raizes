import '#source/client/access/access-dialog.css';
import '#source/client/styles/main.css';
import { loadVisitor } from '#source/client/access/access-client';
import { startPresence } from '#source/client/access/presence';
import { startPage } from '#source/client/app/page';
import { watchSessionEnd } from '#source/client/app/session-end';
import { setPhotos } from '#source/client/photos/person-photos';
import { loadPhotos } from '#source/client/photos/photos-client';
import { loadFamilyChanges } from '#source/client/tree-changes/changes-client';

const visitor = loadVisitor();
watchSessionEnd(visitor);
const [{ linkedPersonId }, loadedChanges, photos] = await Promise.all([
  visitor,
  loadFamilyChanges(),
  loadPhotos(),
]);
setPhotos(photos);
startPage(linkedPersonId, loadedChanges);
startPresence();

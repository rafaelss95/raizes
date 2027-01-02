import '#source/client/styles/main.css';
import { loadVisitor } from '#source/client/access/access-client';
import { startPresence } from '#source/client/access/presence';
import { backgroundParts } from '#source/client/app/background-parts';
import { repeatEarlyPress } from '#source/client/app/early-press';
import { isGuestPage } from '#source/client/app/guest-page';
import { loadParts, loadPartsInTurn } from '#source/client/app/lazy-parts';
import { startPage } from '#source/client/app/page';
import { pageAction } from '#source/client/app/page-actions';
import { firstScreenParts } from '#source/client/app/page-parts';
import { watchSessionEnd } from '#source/client/app/session-end';
import { readStartAnswers } from '#source/client/app/start-answers';
import { ignoreFailure } from '#source/client/controls/elements';
import { loadReadingTexts } from '#source/client/family/reading-texts-client';
import { loadUpdates } from '#source/client/notifications/updates-client';
import { setPhotos } from '#source/client/photos/person-photos';
import { loadPhotos } from '#source/client/photos/photos-client';
import { loadDocuments } from '#source/client/scenes/documents/documents-client';
import {
  markPageStarted,
  tellStartFailure,
  watchFailures,
} from '#source/client/site-failures/failure-watch';
import { loadFamilyChanges } from '#source/client/tree-changes/changes-client';

const OTHER_PARTS_DELAY_IN_MILLISECONDS = 800;
const withoutLink = { linkedPersonId: null };
watchFailures();
try {
  await openPage();
  markPageStarted();
  repeatEarlyPress();
} catch (error) {
  tellStartFailure(error);
}
await Promise.all([
  bringReadingTexts(),
  loadPartsInTurn(backgroundParts(), OTHER_PARTS_DELAY_IN_MILLISECONDS),
]);
if (!isGuestPage()) {
  pageAction('offerRecollection')();
}

async function bringReadingTexts(): Promise<void> {
  try {
    await loadReadingTexts();
  } catch (error) {
    ignoreFailure(error);
  }
}

async function openPage(): Promise<void> {
  readStartAnswers();
  const visitor = loadVisitor();
  watchSessionEnd(visitor);
  const [{ linkedPersonId }, loadedChanges, photos, documents, updates] = await Promise.all([
    isGuestPage() ? withoutLink : visitor,
    loadFamilyChanges(),
    loadPhotos(),
    loadDocuments(),
    loadUpdates(),
    loadParts(firstScreenParts(location.search)),
  ]);
  setPhotos(photos);
  startPage({ documents, linkedPersonId, loaded: loadedChanges, updates, visitor });
  startPresence();
}

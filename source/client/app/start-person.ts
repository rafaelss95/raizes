import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { family, isKnownPerson } from '#source/client/family/family-store';

const DEVELOPMENT_HOST_PATTERN = /^(?:127\.0\.0\.1|\[::1\]|(?:.+\.)?localhost)$/u;
const choice: StartChoice = { hasChosen: false, personId: null };

export function currentStartPersonId(): string {
  return choice.personId ?? family().startPersonId;
}

export function hasChosenStart(): boolean {
  return choice.hasChosen;
}

export function loadStartPerson(hostname: string): void {
  const isDevelopment = DEVELOPMENT_HOST_PATTERN.test(hostname);
  const stored = storedText(StorageKey.START_PERSON);
  choice.personId = isKnownPerson(stored) ? stored : null;
  choice.hasChosen = isDevelopment || stored != null;
  const viewer = storedText(StorageKey.VIEWER) ?? stored;
  if (isKnownPerson(viewer)) {
    rememberViewer(viewer);
  } else if (isDevelopment) {
    rememberViewer(family().startPersonId);
  } else {
    setViewer(null);
  }
}

export function rememberViewer(id: string): void {
  setViewer(id);
  storeText(StorageKey.VIEWER, id);
}

export function storeStartPerson(id: string): void {
  choice.personId = id;
  choice.hasChosen = true;
  viewState.rootId = id;
  storeText(StorageKey.START_PERSON, id);
}

type StartChoice = { hasChosen: boolean; personId: string | null };

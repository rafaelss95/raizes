import type { OpeningElements } from '#source/client/scenes/opening/opening-elements';
import type { OpeningScene } from '#source/client/scenes/opening/opening-types';
import { openWindows, openWindowsStore, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { shownPersonId } from '#source/client/app/page-address';
import { isViewer } from '#source/client/app/viewer';
import { firstName } from '#source/client/family/names';
import { whoText } from '#source/client/scenes/opening/opening-narration';
import { nearestText, openingTexts, treeBeginningText } from '#source/client/texts/opening-texts';

const GRANDPARENTS_LEVEL = 2;
export const windowPaths = [
  {
    buttonId: 'opening-stories',
    name: WindowName.STORIES,
    open: (): void => pageAction('openStories')(),
  },
  {
    buttonId: 'opening-documents',
    name: WindowName.ARCHIVE,
    open: (): void => pageAction('openArchive')(),
  },
] as const;

export function followPath({ name, open }: WindowPath, onReturn: () => void): void {
  const personId = shownPersonId();
  const progress = { wasOpen: false };
  const stopWatching = openWindowsStore.subscribe(() => {
    const isOpen = openWindows().has(name);
    if (isOpen || !progress.wasOpen) {
      progress.wasOpen = isOpen;
      return;
    }
    stopWatching();
    setTimeout(() => {
      if (openWindows().size === 0 && shownPersonId() === personId) {
        onReturn();
      }
    }, 0);
  });
  open();
}

export function nameFirstPath(
  { enterHint, enterTitle }: OpeningElements,
  { depth, id }: OpeningScene,
): void {
  Object.assign(enterTitle, {
    textContent: isViewer(id) ? openingTexts.enterOwn : openingTexts.enter,
  });
  Object.assign(enterHint, {
    textContent: depth < GRANDPARENTS_LEVEL ? treeBeginningText(whoText(id)) : nearest(id),
  });
}

function nearest(id: string): string {
  return isViewer(id) ? openingTexts.nearestOwn : nearestText(firstName(id));
}

type WindowPath = { buttonId: string; name: WindowName; open: () => void };

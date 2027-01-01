import type { OpeningElements } from '#source/client/scenes/opening/opening-elements';
import type { OpeningScene } from '#source/client/scenes/opening/opening-types';
import { openWindows } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { shownPersonId } from '#source/client/app/page-address';
import { isViewer } from '#source/client/app/viewer';
import { firstName } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { whoText } from '#source/client/scenes/opening/opening-narration';
import { nearestText, openingTexts, treeBeginningText } from '#source/client/texts/opening-texts';

const GRANDPARENTS_LEVEL = 2;
export const windowPaths = [
  {
    buttonId: 'opening-stories',
    open: (): void => pageAction('openStories')(),
    windowId: 'stories-modal',
  },
  {
    buttonId: 'opening-documents',
    open: (): void => pageAction('openArchive')(),
    windowId: 'archive-modal',
  },
] as const;

export function followPath({ open, windowId }: WindowPath, onReturn: () => void): void {
  const personId = shownPersonId();
  open();
  elementOf(windowId, HTMLElement).addEventListener(
    'close',
    () => {
      setTimeout(() => {
        if (openWindows().size === 0 && shownPersonId() === personId) {
          onReturn();
        }
      }, 0);
    },
    { once: true },
  );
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

type WindowPath = { buttonId: string; open: () => void; windowId: string };

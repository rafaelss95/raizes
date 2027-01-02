import { openWindows } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { shownPersonId } from '#source/client/app/page-address';
import { isViewer } from '#source/client/app/viewer';
import { firstName } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { whoText } from '#source/client/scenes/opening/opening-narration';
import { nearestText, openingTexts, treeBeginningText } from '#source/client/texts/opening-texts';

const GRANDPARENTS_LEVEL = 2;

export enum OpeningPath {
  DOCUMENTS = 'documents',
  STORIES = 'stories',
  TREE = 'tree',
}

const windowPaths = {
  [OpeningPath.DOCUMENTS]: {
    open: (): void => pageAction('openArchive')(),
    windowId: 'archive-modal',
  },
  [OpeningPath.STORIES]: {
    open: (): void => pageAction('openStories')(),
    windowId: 'stories-modal',
  },
} as const satisfies Record<WindowPath, PathWindow>;

export function firstPathHint(id: string, depth: number): string {
  if (depth < GRANDPARENTS_LEVEL) {
    return treeBeginningText(whoText(id));
  }
  return isViewer(id) ? openingTexts.nearestOwn : nearestText(firstName(id));
}

export function firstPathTitle(id: string): string {
  return isViewer(id) ? openingTexts.enterOwn : openingTexts.enter;
}

export function followPath(path: WindowPath, onReturn: () => void): void {
  const { open, windowId } = windowPaths[path];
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

type PathWindow = { open: () => void; windowId: string };

type WindowPath = Exclude<OpeningPath, OpeningPath.TREE>;

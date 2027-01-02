import { openWindows, openWindowsStore, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { shownPersonId } from '#source/client/app/page-address';
import { isViewer } from '#source/client/app/viewer';
import { firstName } from '#source/client/family/names';
import { whoText } from '#source/client/scenes/opening/opening-narration';
import {
  historyTitle,
  nearestText,
  openingTexts,
  treeBeginningText,
} from '#source/client/texts/opening-texts';

const GRANDPARENTS_LEVEL = 2;

export enum OpeningPath {
  DOCUMENTS = 'documents',
  LINEAGE = 'lineage',
  STORIES = 'stories',
  TREE = 'tree',
}

const windowPaths = {
  [OpeningPath.DOCUMENTS]: {
    name: WindowName.ARCHIVE,
    open: (): void => pageAction('openArchive')(),
  },
  [OpeningPath.LINEAGE]: {
    name: WindowName.LINEAGE,
    open: (): void => pageAction('openLineage')(),
  },
  [OpeningPath.STORIES]: {
    name: WindowName.STORIES,
    open: (): void => pageAction('openStories')(),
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

export function historyPathTitle(id: string): string {
  return isViewer(id) ? openingTexts.readOwnHistory : historyTitle(firstName(id));
}

export function followPath(path: WindowPath, onReturn: () => void): void {
  const { name, open } = windowPaths[path];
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

type PathWindow = { name: WindowName; open: () => void };

type WindowPath = Exclude<OpeningPath, OpeningPath.TREE>;

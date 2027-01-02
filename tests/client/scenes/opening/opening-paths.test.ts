import { expect, test, vi } from 'vitest';
import type { WholePage } from '#tests/client/app/fakes/whole-page';
import { openPerson } from '#source/client/app/open-person';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { setViewer } from '#source/client/app/viewer';
import {
  firstPathHint,
  firstPathTitle,
  followPath,
  historyPathTitle,
  OpeningPath,
} from '#source/client/scenes/opening/opening-paths';
import {
  historyTitle,
  nearestText,
  openingTexts,
  treeBeginningText,
} from '#source/client/texts/opening-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { writtenFamily } from '#tests/support/written-family';

const SETTLED_IN_MILLISECONDS = 1500;
const onReturn = vi.fn<() => void>();

function follow(path: Exclude<OpeningPath, OpeningPath.TREE>, isMotionReduced = false): WholePage {
  onReturn.mockClear();
  const page = openWholePage({ family: writtenFamily(), isMotionReduced });
  followPath(path, onReturn);
  return page;
}

async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(SETTLED_IN_MILLISECONDS);
}

test.each([
  [OpeningPath.STORIES, WindowName.STORIES],
  [OpeningPath.DOCUMENTS, WindowName.ARCHIVE],
  [OpeningPath.LINEAGE, WindowName.LINEAGE],
] as const)('comes back after the window of the %s', async (path, name) => {
  follow(path);
  await settle();
  expect(openWindows().has(name)).toBe(true);
  expect(onReturn).not.toHaveBeenCalled();
  closeWindow(name);
  await settle();
  expect(openWindows().has(name)).toBe(false);
  expect(onReturn).toHaveBeenCalledOnce();
});

test('comes back with the back button and less motion', async () => {
  const { history } = follow(OpeningPath.STORIES, true);
  await settle();
  history.go(-1);
  await settle();
  expect(openWindows().has(WindowName.STORIES)).toBe(false);
  expect(onReturn).toHaveBeenCalledOnce();
});

test('leaves the visitor with the person chosen in a story', async () => {
  follow(OpeningPath.STORIES);
  await settle();
  closeWindow(WindowName.STORIES);
  openPerson('father');
  await settle();
  expect(onReturn).not.toHaveBeenCalled();
});

test('names the first path after who is looking', () => {
  openWholePage();
  setViewer('child');
  expect(firstPathTitle('child')).toBe(openingTexts.enterOwn);
  expect(historyPathTitle('child')).toBe(openingTexts.readOwnHistory);
  expect(firstPathHint('child', 3)).toBe(openingTexts.nearestOwn);
  setViewer(null);
  expect(firstPathTitle('child')).toBe(openingTexts.enter);
  expect(historyPathTitle('child')).toBe(historyTitle('Ana Clara'));
  expect(firstPathHint('child', 3)).toBe(nearestText('Ana Clara'));
  expect(firstPathHint('child', 1)).toBe(treeBeginningText('Ana Clara'));
});

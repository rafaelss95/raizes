import { expect, test, vi } from 'vitest';
import { openedWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { PersonAction } from '#source/client/context-menu/person-action';
import { runPersonAction, viewAs } from '#source/client/context-menu/person-actions';
import { messageState } from '#source/client/controls/message-state';
import { undoFromNotice } from '#source/client/controls/messages';
import { treeLook } from '#source/client/scenes/tree-3d/open-tree';
import { contextMenuCopy, viewingAsText } from '#source/client/texts/context-menu-texts';
import { watchSuggestionOpening } from '#tests/client/app/fakes/suggestion-opening';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

const FATHER_ADDRESS = 'https://tree.example.test/?person=father';

test.each([
  { action: PersonAction.PERSON, id: 'person-panel' },
  { action: PersonAction.TREE_3D, id: 'tree-3d' },
])('opens $id with the action $action', ({ action, id }) => {
  openWholePage();
  openedWindow(WindowName.DATES);
  runPersonAction(action, 'father');
  expect(controlOf(id).hidden).toBe(false);
  expect(openWindows().has(WindowName.DATES)).toBe(false);
});

test('suggests something about the person', () => {
  openWholePage();
  const opening = watchSuggestionOpening();
  controlOf('dates-modal').hidden = false;
  runPersonAction(PersonAction.SUGGEST, 'father');
  expect(opening).toHaveBeenCalledExactlyOnceWith('father');
  expect(controlOf('dates-modal').hidden).toBe(true);
});

test('opens the kinship of the person', () => {
  const openKinship = vi.fn<(id: string | null) => void>();
  openWholePage();
  registerPageActions({ openKinship });
  runPersonAction(PersonAction.KINSHIP, 'father');
  expect(openKinship).toHaveBeenCalledExactlyOnceWith('father');
});

test('selects the person of the generations', () => {
  openWholePage({ search: '?view=generations' });
  runPersonAction(PersonAction.PERSON, 'father');
  expect(viewState.selectedId).toBe('father');
});

test('copies the address of a person, or shows it when the browser refuses', async () => {
  const { copyText } = openWholePage();
  runPersonAction(PersonAction.LINK, 'father');
  await vi.advanceTimersByTimeAsync(1);
  expect(copyText).toHaveBeenCalledExactlyOnceWith(FATHER_ADDRESS);
  expect(messageState.current().notice.text).toBe(contextMenuCopy.linkCopied);
  copyText.mockRejectedValueOnce(new TypeError('The browser refused the copy.'));
  runPersonAction(PersonAction.LINK, 'father');
  await vi.advanceTimersByTimeAsync(1);
  expect(messageState.current().notice.text).toBe(FATHER_ADDRESS);
});

test('sees the tree as someone else and undoes it', () => {
  openWholePage();
  runPersonAction(PersonAction.VIEW_AS, 'mother');
  expect(viewState.rootId).toBe('mother');
  expect(messageState.current().notice.text).toBe(viewingAsText('Clara do Bosque'));
  undoFromNotice();
  expect(viewState.rootId).toBe('child');
  viewAs('father');
  expect(viewState.rootId).toBe('father');
});

test('moves inside the 3D tree that is already open', () => {
  openWholePage();
  runPersonAction(PersonAction.TREE_3D, 'father');
  runPersonAction(PersonAction.TREE_3D, 'mother');
  expect(treeLook.current().captionId).toBe('mother');
});

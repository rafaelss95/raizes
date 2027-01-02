import { expect, test, vi } from 'vitest';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { PersonAction, runPersonAction, viewAs } from '#source/client/context-menu/person-actions';
import { contextMenuCopy, viewingAsText } from '#source/client/texts/context-menu-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

const FATHER_ADDRESS = 'https://tree.example.test/?person=father';

test.each([
  { action: PersonAction.KINSHIP, id: 'kinship-modal' },
  { action: PersonAction.PERSON, id: 'person-panel' },
  { action: PersonAction.TREE_3D, id: 'tree-3d' },
])('opens $id with the action $action', ({ action, id }) => {
  openWholePage();
  controlOf('dates-modal').hidden = false;
  runPersonAction(action, 'father');
  expect(controlOf(id).hidden).toBe(false);
  expect(controlOf('dates-modal').hidden).toBe(true);
});

test('suggests something about the person', () => {
  openWholePage();
  controlOf('dates-modal').hidden = false;
  runPersonAction(PersonAction.SUGGEST, 'father');
  expect(openWindows().get(WindowName.SUGGESTION)).toBe('father');
  expect(controlOf('dates-modal').hidden).toBe(true);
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
  expect(controlOf('notice-text').textContent).toBe(contextMenuCopy.linkCopied);
  copyText.mockRejectedValueOnce(new TypeError('The browser refused the copy.'));
  runPersonAction(PersonAction.LINK, 'father');
  await vi.advanceTimersByTimeAsync(1);
  expect(controlOf('notice-text').textContent).toBe(FATHER_ADDRESS);
});

test('sees the tree as someone else and undoes it', () => {
  openWholePage();
  runPersonAction(PersonAction.VIEW_AS, 'mother');
  expect(viewState.rootId).toBe('mother');
  expect(controlOf('notice-text').textContent).toBe(viewingAsText('Clara do Bosque'));
  controlOf('notice-undo').click();
  expect(viewState.rootId).toBe('child');
  viewAs('father');
  expect(viewState.rootId).toBe('father');
});

test('moves inside the 3D tree that is already open', () => {
  openWholePage();
  runPersonAction(PersonAction.TREE_3D, 'father');
  runPersonAction(PersonAction.TREE_3D, 'mother');
  expect(controlOf('tree-3d-name').textContent).toBe('Clara do Bosque');
});

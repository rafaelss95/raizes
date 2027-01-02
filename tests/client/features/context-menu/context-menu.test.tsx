import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { panelActions, treeActions } from '#source/client/context-menu/menu-actions';
import { hideMenu, showMenu } from '#source/client/context-menu/menu-store';
import { PersonAction } from '#source/client/context-menu/person-action';
import { personOf, setFamily } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { ContextMenu } from '#source/client/features/context-menu/context-menu';
import { absenceTexts } from '#source/client/texts/absence-texts';
import { actionText, contextMenuCopy } from '#source/client/texts/context-menu-texts';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const point = placeAt(1, 1);
const openDossier = vi.fn<(personId?: string) => void>();

function chooseAction(action: PersonAction): void {
  fireEvent.click(screen.getByRole('menuitem', { name: nameOf(action, 'father') }));
}

function nameOf(action: PersonAction, id: string): string {
  return actionText(action, firstName(id));
}

function openFromSheet(id: string): Promise<HTMLElement> {
  showMenu({ actions: panelActions(id), personId: id, point });
  return screen.findByRole('menu', { name: personOf(id).name });
}

function openFromTree(id: string): Promise<HTMLElement> {
  showMenu({ actions: treeActions(id), personId: id, point });
  return screen.findByRole('menu', { name: personOf(id).name });
}

async function moveTo(action: PersonAction, key: string): Promise<void> {
  pressKey(key);
  const item = screen.getByRole('menuitem', { name: nameOf(action, 'father') });
  await waitFor(() => expect(item).toHaveFocus());
}

function pressKey(key: string): void {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

function shownNames(): ReadonlyArray<string | null> {
  return within(screen.getByRole('menu'))
    .getAllByRole('menuitem')
    .map(({ textContent }) => textContent);
}

beforeEach(() => {
  setFamily(sceneFamily);
  viewState.rootId = 'child';
  openDossier.mockReset();
  registerPageActions({ openDossier });
  render(<button type="button">{contextMenuCopy.linkCopied}</button>);
  screen.getByRole('button').focus();
  render(<ContextMenu />);
});

afterEach(hideMenu);

test('opens on a person with what can be done with them', async () => {
  const menu = await openFromTree('father');
  expect(menu).toHaveTextContent('Pai');
  expect(shownNames()).toStrictEqual(
    [
      PersonAction.TREE_3D,
      PersonAction.LINK,
      PersonAction.KINSHIP,
      PersonAction.SUGGEST,
      PersonAction.VIEW_AS,
      PersonAction.PERSON,
    ].map((action) => nameOf(action, 'father')),
  );
  await waitFor(() => expect(menu).toHaveFocus());
});

test('leaves out what does not make sense for the start person', async () => {
  await openFromTree('child');
  expect(shownNames()).toStrictEqual(
    [PersonAction.TREE_3D, PersonAction.LINK, PersonAction.SUGGEST, PersonAction.PERSON].map(
      (action) => nameOf(action, 'child'),
    ),
  );
});

test('moves between the actions with the keyboard', async () => {
  await openFromTree('father');
  await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
  await moveTo(PersonAction.TREE_3D, 'ArrowDown');
  await moveTo(PersonAction.PERSON, 'ArrowUp');
  await moveTo(PersonAction.VIEW_AS, 'ArrowUp');
  await moveTo(PersonAction.TREE_3D, 'Home');
  await moveTo(PersonAction.PERSON, 'End');
  await moveTo(PersonAction.TREE_3D, 'ArrowDown');
});

test.each(['Escape', 'Tab'])('closes with %s and returns the focus', async (key) => {
  await openFromTree('father');
  pressKey(key);
  await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  expect(screen.getByRole('button')).toHaveFocus();
});

test('runs the chosen action and closes', async () => {
  await openFromSheet('father');
  chooseAction(PersonAction.DOSSIER);
  expect(openDossier).toHaveBeenCalledExactlyOnceWith('father');
  await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
});

test('changes to another person while open', async () => {
  await openFromTree('father');
  await openFromTree('mother');
  expect(screen.getAllByRole('menu')).toHaveLength(1);
});

test('returns the focus to the page before an action opens a window', async () => {
  const focused: (Element | null)[] = [];
  openDossier.mockImplementation(() => {
    focused.push(document.activeElement);
  });
  await openFromSheet('father');
  chooseAction(PersonAction.DOSSIER);
  expect(focused).toStrictEqual([screen.getByRole('button')]);
});

test('asks what would change only about someone deceased', async () => {
  await openFromSheet('father');
  expect(shownNames()).not.toContain(absenceTexts.title);
  setFamily(familyWithPerson('father', { isDeceased: true }));
  await openFromSheet('father');
  expect(shownNames()).toContain(absenceTexts.title);
});

test.each([
  {
    actions: [
      PersonAction.FAMILY_SHEET,
      PersonAction.DESCENDANTS,
      PersonAction.DOSSIER,
      PersonAction.LINK,
    ],
    id: 'father',
  },
  { actions: [PersonAction.FAMILY_SHEET, PersonAction.DOSSIER, PersonAction.LINK], id: 'child' },
])('gathers in the sheet of $id what can be taken from it', async ({ actions, id }) => {
  await openFromSheet(id);
  expect(shownNames()).toStrictEqual(actions.map((action) => nameOf(action, id)));
});

test('offers a guest neither a dossier nor a suggestion', async () => {
  setFamily({ ...sceneFamily, isGuest: true });
  await openFromSheet('father');
  expect(shownNames()).not.toContain(nameOf(PersonAction.DOSSIER, 'father'));
  hideMenu();
  await openFromTree('father');
  expect(shownNames()).not.toContain(nameOf(PersonAction.SUGGEST, 'father'));
});

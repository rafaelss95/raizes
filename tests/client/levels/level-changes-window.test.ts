import { expect, test } from 'vitest';
import type { Family, LevelChange, Person } from '#source/client/family/family-types';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Evidence, Proof, ScaleLevel, SubjectKind } from '#source/client/family/family-types';
import { shownNotifications } from '#source/client/notifications/notification-store';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';
import { editOf, entryOf } from '#tests/support/tree-entries';

const CREATED_AT = '2026-03-04T12:00:00.000Z';
const NOTE = 'Os pais são muito prováveis. As datas combinam. Falta o batismo.';
const rise = {
  after: ScaleLevel.VERY_PROBABLE,
  before: ScaleLevel.PROBABLE,
  childId: 'father',
  createdAt: CREATED_AT,
} as const;
const bothParents = [
  { ...rise, parentId: 'grandfather' },
  { ...rise, parentId: 'grandmother' },
];
const matched = {
  notes: [NOTE],
  parentageEvidence: Evidence.MATCH,
  parentageProof: Proof.PROBABLE,
};

function changedPerson(person: Person, changes: Partial<Person>): Person {
  return { ...person, ...changes };
}

function familyAfter(
  levelChanges: ReadonlyArray<LevelChange>,
  father: Partial<Person> = matched,
): Family {
  return {
    ...sceneFamily,
    levelChanges,
    people: sceneFamily.people.map((person) =>
      person.id === 'father' ? changedPerson(person, father) : person,
    ),
    updates: [
      {
        createdAt: CREATED_AT,
        id: 'level-changes-1',
        subject: { id: CREATED_AT, kind: SubjectKind.LEVELS },
        title: 'Levels',
      },
    ],
  };
}

function explainLevelsOf(id: string): void {
  pageAction('openPerson')(id);
  press({ data: { help: 'levels' } });
}

test('opens from the notice and takes the visitor to the person', () => {
  openWholePage({ family: familyAfter(bothParents) });
  const notice = shownNotifications().find(({ id }) => id === 'level-changes-1');
  expect(notice?.target).toStrictEqual({ name: WindowName.LEVEL_CHANGES, value: '' });
  showWindow(WindowName.LEVEL_CHANGES, '');
  const text = controlOf('level-changes-body').textContent;
  expect(text).toContain('4 de março de 2026');
  expect(text).toContain('Subiu. Pai e mãe: de Provável para Muito provável');
  expect(text).toContain('As datas combinam.');
  press({ data: { person: 'father' }, inside: 'level-changes-body' });
  expect(controlOf('level-changes-modal').hidden).toBe(true);
  expect(controlOf('level-moves').textContent).toContain('Subiu em 04/03/2026');
});

test('opens from the explanation of the levels, only when something changed', () => {
  openWholePage({ family: familyAfter(bothParents) });
  explainLevelsOf('father');
  press({ data: { levelChanges: '' } });
  expect(controlLike({ part: 'help-note' }).hidden).toBe(true);
  expect(controlOf('level-changes-modal').hidden).toBe(false);
  openWholePage();
  explainLevelsOf('father');
  expect(controlLike({ part: 'help-note' }).textContent).not.toContain(levelMoveTexts.see);
  showWindow(WindowName.LEVEL_CHANGES, '');
  expect(controlOf('level-changes-body').textContent).toContain(levelMoveTexts.empty);
});

test('hides from the sheet a change that no longer holds', () => {
  openWholePage({ family: familyAfter(bothParents, { parentageProof: Proof.DOCUMENT }) });
  pageAction('openPerson')('father');
  expect(controlOf('level-moves').hidden).toBe(true);
});

test('tells a change that an administrator makes in the page', () => {
  const built = familyAfter([]);
  openWholePage({ family: built });
  const edit = editOf(
    'father',
    { facts: {}, parentageProof: Proof.PROBABLE },
    { facts: {}, parentageProof: Proof.DOCUMENT },
  );
  const entries = [entryOf(1, edit)];
  setBuiltFamily(built, { entries });
  const notice = shownNotifications().find(({ id }) => id.startsWith('tree-change-'));
  expect(notice?.detail).toBe('Filiação. Pai e mãe: de Muito provável para Confirmado');
  showWindow(WindowName.LEVEL_CHANGES, '');
  expect(controlsLike({ data: { person: 'father' }, inside: 'level-changes-body' })).toHaveLength(
    1,
  );
});

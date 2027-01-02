import { expect, test } from 'vitest';
import { WindowName } from '#source/client/app/open-windows';
import { Proof } from '#source/client/family/family-types';
import { levelDays } from '#source/client/levels/level-days';
import { shownNotifications } from '#source/client/notifications/notification-store';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { bothParents, familyAfter } from '#tests/support/level-change-family';
import { editOf, entryOf } from '#tests/support/tree-entries';

test('has a notice that leads to the window', () => {
  openWholePage({ family: familyAfter(bothParents) });
  const notice = shownNotifications().find(({ id }) => id === 'level-changes-1');
  expect(notice?.target).toStrictEqual({ name: WindowName.LEVEL_CHANGES, value: '' });
});

test('tells a change that an administrator makes in the page', () => {
  const built = familyAfter([]);
  openWholePage({ family: built });
  const edit = editOf(
    'father',
    { facts: {}, parentageProof: Proof.PROBABLE },
    { facts: {}, parentageProof: Proof.DOCUMENT },
  );
  setBuiltFamily(built, { entries: [entryOf(1, edit)] });
  const notice = shownNotifications().find(({ id }) => id.startsWith('tree-change-'));
  expect(notice?.detail).toBe('Filiação. Pai e mãe: de Muito provável para Confirmado');
  const changedIds = levelDays().flatMap(({ people }) =>
    people.map((steps) => steps.at(0)?.childId),
  );
  expect(changedIds).toStrictEqual(['father']);
});
